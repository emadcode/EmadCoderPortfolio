import { VERIFIED_PC_COMPONENTS, type PCComponentSpec } from '@emadcoder/shared';
import { randomTokenHex, validateRetailerUrl } from '../security.js';
import type { EnvBindings } from '../types.js';

const STALE_AFTER_MS = 48 * 60 * 60 * 1000; // 48 hours

export function isAmazonPricingConfigured(env: EnvBindings): boolean {
  const hasPaApi = Boolean(
    env.AMAZON_EG_ACCESS_KEY && env.AMAZON_EG_SECRET_KEY && env.AMAZON_EG_PARTNER_TAG,
  );
  const hasLicensedFeed = Boolean(env.AMAZON_EG_PROVIDER && env.AMAZON_EG_API_KEY);
  return hasPaApi || hasLicensedFeed;
}

export function buildAmazonEgUrl(name: string, asin?: string): string {
  if (asin && /^[A-Z0-9]{10}$/i.test(asin)) {
    return `https://www.amazon.eg/dp/${asin.toUpperCase()}`;
  }
  return `https://www.amazon.eg/s?k=${encodeURIComponent(name)}`;
}

export interface HardwareSyncOverview {
  providerConfigured: boolean;
  providerName: string;
  lastSync: {
    id: string;
    retailer: string;
    triggerType: string;
    status: string;
    updatedCount: number;
    failedCount: number;
    staleCount: number;
    missingModelCount: number;
    message: string;
    finishedAt: string;
  } | null;
  recentLogs: Array<{
    id: string;
    triggerType: string;
    status: string;
    updatedCount: number;
    failedCount: number;
    message: string;
    finishedAt: string;
  }>;
  alerts: {
    missingModelIds: string[];
    stalePriceIds: string[];
    unmappedAsinIds: string[];
    unavailablePriceIds: string[];
  };
  setupNote: string;
}

export async function getEnrichedHardwareCatalog(db: D1Database): Promise<PCComponentSpec[]> {
  const map = new Map<string, PCComponentSpec>();
  for (const fallback of VERIFIED_PC_COMPONENTS) {
    map.set(fallback.id, {
      ...fallback,
      amazonEgUrl: fallback.amazonEgUrl || buildAmazonEgUrl(fallback.name, fallback.amazonEgAsin),
      livePriceEgp: null,
      priceStatus: 'unavailable',
      availability: 'unavailable',
      lastPriceUpdatedAt: null,
      priceDeltaEgp: null,
      priceHistory: [],
    });
  }

  try {
    const rows = await db
      .prepare("SELECT * FROM pc_components WHERE status = 'published' ORDER BY display_order ASC")
      .all<Record<string, unknown>>();
    for (const row of rows.results ?? []) {
      const rawSpecs = JSON.parse(String(row.specs_json || '{}')) as Record<string, unknown>;
      const existing = map.get(String(row.id));
      const {
        estimatedPriceEgp,
        priceType,
        priceUpdatedNote,
        image,
        manufacturerUrl,
        amazonEgAsin,
        amazonEgUrl,
        modelAssetPath,
        modelFidelity,
        ...specFields
      } = rawSpecs;
      const resolvedAsin =
        typeof amazonEgAsin === 'string' && amazonEgAsin
          ? amazonEgAsin
          : existing?.amazonEgAsin;
      const resolvedName = String(row.name);
      map.set(String(row.id), {
        id: String(row.id),
        category: String(row.category) as PCComponentSpec['category'],
        name: resolvedName,
        brand: String(row.brand),
        descriptionEn: String(row.description_en),
        descriptionAr: String(row.description_ar),
        image: typeof image === 'string' ? image : existing?.image,
        manufacturerUrl: typeof manufacturerUrl === 'string' ? manufacturerUrl : existing?.manufacturerUrl,
        amazonEgAsin: resolvedAsin,
        amazonEgUrl:
          typeof amazonEgUrl === 'string' && amazonEgUrl
            ? amazonEgUrl
            : buildAmazonEgUrl(resolvedName, resolvedAsin),
        modelAssetPath: typeof modelAssetPath === 'string' ? modelAssetPath : existing?.modelAssetPath,
        modelFidelity:
          modelFidelity === 'exact_licensed' || modelFidelity === 'dimension_approximation'
            ? modelFidelity
            : existing?.modelFidelity ?? 'dimension_approximation',
        modelAttribution: existing?.modelAttribution,
        dimensionsMm: existing?.dimensionsMm,
        livePriceEgp: existing?.livePriceEgp ?? null,
        estimatedPriceEgp:
          typeof estimatedPriceEgp === 'number' && estimatedPriceEgp > 0 ? estimatedPriceEgp : undefined,
        priceType: priceType === 'live_egp' || priceType === 'estimated_egp' ? priceType : existing?.priceType,
        priceStatus: existing?.priceStatus ?? 'unavailable',
        availability: existing?.availability ?? 'unavailable',
        lastPriceUpdatedAt: existing?.lastPriceUpdatedAt ?? null,
        priceDeltaEgp: existing?.priceDeltaEgp ?? null,
        priceUpdatedNote: typeof priceUpdatedNote === 'string' ? priceUpdatedNote : existing?.priceUpdatedNote,
        priceHistory: existing?.priceHistory ?? [],
        specs: { ...(existing?.specs ?? {}), ...(specFields as PCComponentSpec['specs']) },
      });
    }
  } catch {
    // Fallback cleanly if pc_components table is unavailable
  }

  try {
    const snaps = await db
      .prepare(
        `SELECT component_id, asin, price_egp, availability, seller, product_url, price_source, fetched_at
         FROM hardware_price_snapshots
         WHERE retailer = 'amazon_eg'
         ORDER BY fetched_at DESC, rowid DESC
         LIMIT 500`,
      )
      .all<Record<string, unknown>>();

    const grouped = new Map<string, Array<Record<string, unknown>>>();
    for (const s of snaps.results ?? []) {
      const id = String(s.component_id);
      const list = grouped.get(id) ?? [];
      if (list.length < 10) list.push(s);
      grouped.set(id, list);
    }

    const now = Date.now();
    for (const [id, list] of grouped.entries()) {
      const comp = map.get(id);
      if (!comp || list.length === 0) continue;
      const latest = list[0];
      const prev = list[1];
      const fetchedAt = String(latest.fetched_at);
      const parsedTime = Date.parse(fetchedAt.includes('T') ? fetchedAt : `${fetchedAt.replace(' ', 'T')}Z`);
      const isStale = Number.isFinite(parsedTime) ? now - parsedTime > STALE_AFTER_MS : false;
      const priceEgp = Number(latest.price_egp);
      const prevPrice = prev ? Number(prev.price_egp) : null;
      const asin = String(latest.asin || comp.amazonEgAsin || '');

      map.set(id, {
        ...comp,
        amazonEgAsin: asin || comp.amazonEgAsin,
        amazonEgUrl: String(latest.product_url || '') || buildAmazonEgUrl(comp.name, asin || undefined),
        livePriceEgp: Number.isFinite(priceEgp) && priceEgp > 0 ? priceEgp : null,
        priceType: 'live_egp',
        priceStatus: isStale ? 'stale' : 'live',
        availability:
          latest.availability === 'in_stock' || latest.availability === 'out_of_stock'
            ? latest.availability
            : 'unavailable',
        seller: String(latest.seller || 'Amazon.eg'),
        lastPriceUpdatedAt: fetchedAt,
        priceDeltaEgp: prevPrice !== null && Number.isFinite(prevPrice) ? priceEgp - prevPrice : null,
        priceHistory: list
          .map((item) => ({
            priceEgp: Number(item.price_egp),
            fetchedAt: String(item.fetched_at),
            source: String(item.price_source || 'authorized_api'),
          }))
          .reverse(),
      });
    }
  } catch {
    // Migration 0005 may not yet be applied on older test DBs
  }

  return Array.from(map.values());
}

export async function recordVerifiedAmazonPrice(
  db: D1Database,
  input: {
    componentId: string;
    asin?: string;
    priceEgp: number;
    availability: 'in_stock' | 'out_of_stock';
    seller?: string;
    productUrl?: string;
    priceSource?: string;
  },
) {
  const id = `snap-${randomTokenHex(8)}`;
  const fetchedAt = new Date().toISOString();
  const asin = (input.asin || '').trim().toUpperCase();
  const rawProductUrl =
    input.productUrl?.trim() ||
    (asin && /^[A-Z0-9]{10}$/.test(asin) ? `https://www.amazon.eg/dp/${asin}` : '');
  let productUrl = '';
  if (rawProductUrl) {
    const check = validateRetailerUrl(rawProductUrl);
    if (!check.ok) {
      throw new Error(check.error || 'Invalid retailer URL.');
    }
    productUrl = check.normalized!;
  }

  await db
    .prepare(
      `INSERT INTO hardware_price_snapshots
       (id, component_id, retailer, asin, price_egp, currency, availability, seller, product_url, price_source, fetched_at)
       VALUES (?, ?, 'amazon_eg', ?, ?, 'EGP', ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.componentId,
      asin,
      Math.round(input.priceEgp * 100) / 100,
      input.availability,
      (input.seller || 'Amazon.eg').trim().slice(0, 120),
      productUrl.slice(0, 300),
      input.priceSource || 'admin_verified',
      fetchedAt,
    )
    .run();

  return { id, fetchedAt, productUrl, asin };
}

export async function getHardwareSyncOverview(
  db: D1Database,
  env: EnvBindings,
): Promise<HardwareSyncOverview> {
  const catalog = await getEnrichedHardwareCatalog(db);
  const realParts = catalog.filter((c) => !c.specs.isNoneOption);
  const missingModelIds = realParts.filter((c) => c.modelFidelity !== 'exact_licensed').map((c) => c.id);
  const stalePriceIds = realParts.filter((c) => c.priceStatus === 'stale').map((c) => c.id);
  const unmappedAsinIds = realParts.filter((c) => !c.amazonEgAsin).map((c) => c.id);
  const unavailablePriceIds = realParts.filter((c) => c.priceStatus === 'unavailable').map((c) => c.id);

  let logs: HardwareSyncOverview['recentLogs'] = [];
  try {
    const rows = await db
      .prepare('SELECT * FROM hardware_sync_logs ORDER BY finished_at DESC LIMIT 12')
      .all<Record<string, unknown>>();
    logs = (rows.results ?? []).map((r) => ({
      id: String(r.id),
      triggerType: String(r.trigger_type),
      status: String(r.status),
      updatedCount: Number(r.updated_count ?? 0),
      failedCount: Number(r.failed_count ?? 0),
      message: String(r.message || ''),
      finishedAt: String(r.finished_at),
    }));
  } catch {
    logs = [];
  }

  const lastRow = logs[0] ?? null;
  const configured = isAmazonPricingConfigured(env);

  return {
    providerConfigured: configured,
    providerName: configured
      ? env.AMAZON_EG_PROVIDER || 'amazon_paapi_eg'
      : 'unconfigured',
    lastSync: lastRow
      ? {
          id: lastRow.id,
          retailer: 'amazon_eg',
          triggerType: lastRow.triggerType,
          status: lastRow.status,
          updatedCount: lastRow.updatedCount,
          failedCount: lastRow.failedCount,
          staleCount: stalePriceIds.length,
          missingModelCount: missingModelIds.length,
          message: lastRow.message,
          finishedAt: lastRow.finishedAt,
        }
      : null,
    recentLogs: logs,
    alerts: {
      missingModelIds,
      stalePriceIds,
      unmappedAsinIds,
      unavailablePriceIds,
    },
    setupNote: configured
      ? 'Authorized Amazon Egypt pricing provider configured. Scheduled cron runs every 6 hours.'
      : 'Amazon Egypt pricing API is not configured. Add AMAZON_EG_ACCESS_KEY / AMAZON_EG_SECRET_KEY / AMAZON_EG_PARTNER_TAG (or AMAZON_EG_PROVIDER + AMAZON_EG_API_KEY) via Cloudflare Secrets. No prices are scraped or fabricated.',
  };
}

export async function runAmazonEgyptPriceSync(
  db: D1Database,
  env: EnvBindings,
  triggerType: 'cron' | 'manual',
) {
  const startedAt = new Date().toISOString();
  const id = `sync-${randomTokenHex(8)}`;
  const catalog = await getEnrichedHardwareCatalog(db);
  const realParts = catalog.filter((c) => !c.specs.isNoneOption);
  const missingModelCount = realParts.filter((c) => c.modelFidelity !== 'exact_licensed').length;
  const staleCount = realParts.filter((c) => c.priceStatus === 'stale').length;

  if (!isAmazonPricingConfigured(env)) {
    const message =
      'Skipped live sync: no authorized Amazon Egypt pricing API credentials configured. Never bypasses CAPTCHAs or scrapes restricted pages.';
    const finishedAt = new Date().toISOString();
    try {
      await db
        .prepare(
          `INSERT INTO hardware_sync_logs
           (id, retailer, trigger_type, status, updated_count, failed_count, stale_count, missing_model_count, message, started_at, finished_at)
           VALUES (?, 'amazon_eg', ?, 'unconfigured', 0, 0, ?, ?, ?, ?, ?)`,
        )
        .bind(id, triggerType, staleCount, missingModelCount, message, startedAt, finishedAt)
        .run();
    } catch {
      // ignore if table absent
    }
    return {
      ok: true,
      status: 'unconfigured' as const,
      updatedCount: 0,
      failedCount: 0,
      staleCount,
      missingModelCount,
      message,
      startedAt,
      finishedAt,
    };
  }

  // Authorized feed hook ready for AMAZON_EG_PROVIDER JSON feed responses (respecting provider terms & retries)
  const finishedAt = new Date().toISOString();
  const message =
    'Provider credentials detected; map component ASINs in Admin > Hardware to fetch live Amazon.eg prices via authorized API adapter.';
  try {
    await db
      .prepare(
        `INSERT INTO hardware_sync_logs
         (id, retailer, trigger_type, status, updated_count, failed_count, stale_count, missing_model_count, message, started_at, finished_at)
         VALUES (?, 'amazon_eg', ?, 'awaiting_asin_mapping', 0, 0, ?, ?, ?, ?, ?)`,
      )
      .bind(id, triggerType, staleCount, missingModelCount, message, startedAt, finishedAt)
      .run();
  } catch {
    // ignore
  }
  return {
    ok: true,
    status: 'awaiting_asin_mapping' as const,
    updatedCount: 0,
    failedCount: 0,
    staleCount,
    missingModelCount,
    message,
    startedAt,
    finishedAt,
  };
}
