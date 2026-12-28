import {
  EGYPTIAN_HARDWARE_RETAILERS,
  EGYPTIAN_MARKET_LAPTOPS,
  EUROPEAN_HARDWARE_RETAILERS,
  VERIFIED_PC_COMPONENTS,
  getEffectiveComponentPriceEgp,
  type EgyptianLaptopProduct,
  type PCComponentSpec,
} from '@emadcoder/shared/hardware';
import { useComponentAssetManifest, useLaptopAssetManifest } from '../lib/assetManifestClient.js';
import { Box, ArrowLeft, ArrowRight, Check, ExternalLink, HardDrive, Image as ImageIcon, Minus, PackageCheck, ShieldCheck } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { HardwareReviewsPanel } from '../components/HardwareReviewsPanel.js';
import { ProductGalleryViewer } from '../components/ProductGalleryViewer.js';
import { SplitHeading } from '../components/SplitHeading.js';
import type { InspectableCategory } from '../components/three/HardwareComponentScene.js';
import { useAppStore } from '../store/useAppStore.js';

const LazyHardwareComponentShowroom = lazy(
  () => import('../components/three/HardwareComponentShowroom.js'),
);
const LazyLaptop3DShowroom = lazy(
  () => import('../components/three/Laptop3DShowroom.js'),
);

function getComponentFallbackImage(category: PCComponentSpec['category']): string {
  switch (category) {
    case 'cpu':
      return 'images/hardware/parts/cpu.jpg';
    case 'motherboard':
      return 'images/hardware/parts/motherboard.jpg';
    case 'gpu':
      return 'images/hardware/parts/gpu.jpg';
    case 'ram':
      return 'images/hardware/parts/ram.jpg';
    case 'storage':
    case 'hdd':
      return 'images/hardware/parts/ssd.jpg';
    case 'psu':
      return 'images/hardware/parts/psu.jpg';
    case 'case':
      return 'images/hardware/parts/case.jpg';
    case 'cooling':
    case 'fans':
      return 'images/hardware/parts/cooling.jpg';
    default:
      return 'images/hardware/builds/gaming-1440p.jpg';
  }
}

export function HardwareDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    language,
    market,
    setMarket,
    requestComponentChange,
    setOwnedPcSlot,
    dispatchLaptopViewerCommand,
  } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const [detailViewMode, setDetailViewMode] = useState<'gallery' | '3d'>('gallery');
  const [laptopSelectedPart, setLaptopSelectedPart] = useState<import('../components/three/LaptopDiagnosticScene.js').LaptopPartId | null>(null);

  const component = useMemo<PCComponentSpec | undefined>(
    () => VERIFIED_PC_COMPONENTS.find((c) => c.id === id && !c.specs.isNoneOption),
    [id],
  );
  const laptop = useMemo<EgyptianLaptopProduct | undefined>(
    () => EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === id),
    [id],
  );
  const laptopAssetManifest = useLaptopAssetManifest(laptop?.id);
  const componentAssetManifest = useComponentAssetManifest(component?.id);

  // Inject verified Product JSON-LD (no fabricated prices or ratings)
  useEffect(() => {
    const item = component || laptop;
    if (!item) return;

    const ld: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: item.name,
      brand: { '@type': 'Brand', name: item.brand },
      sku: laptop ? laptop.modelNumber : component?.amazonEgAsin || item.id,
      url: window.location.href,
      description: component
        ? component.descriptionEn
        : `${laptop!.name} (${laptop!.modelNumber}) — ${laptop!.specs.cpu}, ${laptop!.specs.gpu}, ${laptop!.specs.ram}, ${laptop!.specs.storage}.`,
    };

    if (component?.manufacturerUrl || laptop?.manufacturerUrl) {
      ld.sameAs = component?.manufacturerUrl || laptop?.manufacturerUrl;
    }

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'hw-product-jsonld';
    script.textContent = JSON.stringify(ld);
    document.getElementById('hw-product-jsonld')?.remove();
    document.head.appendChild(script);
    return () => {
      document.getElementById('hw-product-jsonld')?.remove();
    };
  }, [component, laptop]);

  const activeRetailers = market === 'eu' ? EUROPEAN_HARDWARE_RETAILERS : EGYPTIAN_HARDWARE_RETAILERS;

  if (!component && !laptop) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          {isAr ? 'المنتج غير موجود' : 'Hardware item not found'}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {isAr
            ? 'لم نجد هذا المعرّف في قاعدة بيانات القطع أو أجهزة اللابتوب الموثقة.'
            : 'We could not find this identifier in the verified PC components or laptop catalog.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            to="/hardware"
            className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            {isAr ? 'مُجمّع الكمبيوتر' : 'Browse PC Builder'}
          </Link>
          <Link
            to="/services"
            className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            {isAr ? 'دليل اللابتوب' : 'Browse Laptops'}
          </Link>
        </div>
      </div>
    );
  }

  const itemName = component ? component.name : laptop!.name;
  const itemBrand = component ? component.brand : laptop!.brand;
  const itemImage = component
    ? component.image || getComponentFallbackImage(component.category)
    : laptop!.image;
  const manufacturerUrl = component ? component.manufacturerUrl : laptop!.manufacturerUrl;
  const lastUpdated = (component ? component.verifiedDate || component.lastUpdated : laptop!.verifiedDate || laptop!.lastUpdated) ?? '2026-12-26';
  const specSourceName = component ? component.specSourceName || `${component.brand} Official Specs` : laptop!.specSourceName;
  const unavail = isAr ? 'غير متوفر' : 'Unavailable';
  const pros = component ? (isAr ? component.prosAr : component.prosEn) : isAr ? laptop!.prosAr : laptop!.prosEn;
  const cons = component ? (isAr ? component.consAr : component.consEn) : isAr ? laptop!.consAr : laptop!.consEn;
  const searchQuery = laptop ? `${laptop.name} ${laptop.modelNumber}` : component!.name;

  const relatedItems = component
    ? VERIFIED_PC_COMPONENTS.filter(
        (c) => c.id !== component.id && c.category === component.category && !c.specs.isNoneOption,
      ).slice(0, 3)
    : EGYPTIAN_MARKET_LAPTOPS.filter(
        (l) => l.id !== laptop!.id && (l.category === laptop!.category || l.brand === laptop!.brand),
      ).slice(0, 3);

  const specRows: Array<{ label: string; value: string }> = component
    ? ([
        component.specs.architecture && { label: isAr ? 'المعمارية' : 'Architecture', value: component.specs.architecture },
        component.specs.releaseYear && { label: isAr ? 'سنة الإصدار' : 'Release Year', value: String(component.specs.releaseYear) },
        component.specs.socket && { label: isAr ? 'المقبس (Socket)' : 'Socket', value: component.specs.socket },
        component.specs.chipset && { label: isAr ? 'الشريحة (Chipset)' : 'Chipset', value: component.specs.chipset },
        component.specs.cores && {
          label: isAr ? 'الأنوية / المسارات' : 'Cores / Threads',
          value: `${component.specs.cores}C / ${component.specs.threads ?? '—'}T`,
        },
        component.specs.l3CacheMb && { label: isAr ? 'ذاكرة L3' : 'L3 Cache', value: `${component.specs.l3CacheMb} MB` },
        component.specs.vramGb && {
          label: 'VRAM',
          value: `${component.specs.vramGb}GB ${component.specs.memoryType ?? ''}`.trim(),
        },
        component.specs.memoryBusBit && {
          label: isAr ? 'عرض الناقل / النطاق' : 'Memory Bus / Bandwidth',
          value: `${component.specs.memoryBusBit}-bit${component.specs.memoryBandwidthGbps ? ` · ${component.specs.memoryBandwidthGbps} GB/s` : ''}`,
        },
        component.specs.boostClockMhz && {
          label: isAr ? 'تردد التعزيز (Boost)' : 'Boost Clock',
          value: component.category === 'cpu' ? `${(component.specs.boostClockMhz / 1000).toFixed(2)} GHz` : `${component.specs.boostClockMhz} MHz`,
        },
        component.specs.pcieInterface && { label: 'PCIe Interface', value: component.specs.pcieInterface },
        component.specs.displayOutputs && { label: isAr ? 'مخارج العرض' : 'Display Outputs', value: component.specs.displayOutputs },
        component.specs.rayTracing && { label: isAr ? 'تتبع الأشعة' : 'Ray Tracing', value: component.specs.rayTracing },
        component.specs.upscalingTech && { label: isAr ? 'تقنية الترقية' : 'Upscaling Tech', value: component.specs.upscalingTech },
        component.targetResolution && { label: isAr ? 'الدقة المستهدفة' : 'Target Resolution', value: component.targetResolution },
        component.specs.integratedGraphics && { label: isAr ? 'معالج رسومي مدمج' : 'Integrated Graphics', value: component.specs.integratedGraphics },
        component.specs.tdpWatts && { label: isAr ? 'الطاقة التصميمية (TDP)' : 'TDP / TBP', value: `${component.specs.tdpWatts}W` },
        component.specs.recommendedPsuWatts && { label: isAr ? 'الباور سبلاي الموصى به' : 'Recommended PSU', value: `${component.specs.recommendedPsuWatts}W` },
        component.specs.powerConnector && {
          label: isAr ? 'منفذ الطاقة' : 'Power Connector',
          value: component.specs.powerConnectorDetail || component.specs.powerConnector,
        },
        component.specs.lengthMm && { label: isAr ? 'الطول' : 'Length', value: `${component.specs.lengthMm} mm` },
        component.specs.slotThickness && { label: isAr ? 'سماكة الخانات' : 'Slot Thickness', value: `~${component.specs.slotThickness} slots` },
        component.specs.ramType && { label: isAr ? 'نوع الذاكرة' : 'Memory Type', value: component.specs.ramType },
        component.specs.capacityGb && { label: isAr ? 'السعة' : 'Capacity', value: `${component.specs.capacityGb} GB` },
        component.specs.formFactor && { label: isAr ? 'الحجم القياسي' : 'Form Factor', value: component.specs.formFactor },
        component.specs.wattage && { label: isAr ? 'القدرة الكهربائية' : 'Wattage', value: `${component.specs.wattage}W` },
        component.specs.connectors && { label: isAr ? 'الكابلات' : 'Connectors', value: component.specs.connectors },
        component.specs.maxGpuLengthMm && { label: isAr ? 'أقصى طول كرت شاشة' : 'Max GPU Clearance', value: `${component.specs.maxGpuLengthMm} mm` },
        component.specs.maxCoolerHeightMm && { label: isAr ? 'أقصى ارتفاع مبرد هوائي' : 'Max Cooler Height', value: `${component.specs.maxCoolerHeightMm} mm` },
        component.specs.coolerHeightMm && { label: isAr ? 'ارتفاع المبرد' : 'Cooler Height', value: `${component.specs.coolerHeightMm} mm` },
        component.specs.radiatorMm && { label: isAr ? 'مقاس الرادياتير' : 'Radiator Size', value: `${component.specs.radiatorMm} mm` },
        component.specs.maxRadiatorMm && { label: isAr ? 'أقصى رادياتير مدعوم' : 'Max Radiator Support', value: `${component.specs.maxRadiatorMm} mm` },
        component.specs.supportedFormFactors && { label: isAr ? 'أحجام اللوحات المدعومة' : 'Supported Form Factors', value: component.specs.supportedFormFactors.join(', ') },
        { label: isAr ? 'مصدر المواصفات' : 'Spec Source', value: `${specSourceName} (${lastUpdated})` },
      ].filter(Boolean) as Array<{ label: string; value: string }>)
    : [
        { label: isAr ? laptop!.identifierLabelAr : laptop!.identifierLabelEn, value: laptop!.modelNumber },
        { label: isAr ? 'المعالج' : 'CPU', value: laptop!.specs.cpu },
        { label: isAr ? 'كرت الشاشة' : 'GPU', value: laptop!.specs.gpu },
        { label: isAr ? 'طاقة الكرت (TGP)' : 'GPU TGP', value: laptop!.gpuTgp || unavail },
        { label: isAr ? 'الذاكرة (RAM)' : 'Memory (RAM)', value: laptop!.specs.ram },
        { label: isAr ? 'منافذ الرام والترقية' : 'RAM Upgrade Slots', value: laptop!.upgradeSlots.ramSlots || unavail },
        { label: isAr ? 'التخزين ومنافذه' : 'Storage & Slots', value: `${laptop!.specs.storage} · ${laptop!.upgradeSlots.storageSlots}` },
        { label: isAr ? 'الشاشة (تفاصيل اللوحة)' : 'Display Panel', value: laptop!.panelDetails || `${laptop!.specs.display} · ${laptop!.specs.refreshRate}` },
        { label: isAr ? 'البطارية' : 'Battery', value: laptop!.specs.battery },
        { label: isAr ? 'المنافذ' : 'Ports', value: laptop!.specs.ports },
        { label: isAr ? 'نظام التبريد' : 'Cooling', value: laptop!.specs.cooling },
        { label: isAr ? 'الوزن' : 'Weight', value: laptop!.specs.weight },
        { label: isAr ? 'مصدر المواصفات' : 'Spec Source', value: `${specSourceName} (${lastUpdated})` },
      ];

  const effPrice = component ? getEffectiveComponentPriceEgp(component) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:px-6 lg:py-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
        <Link
          to={component ? '/hardware' : '/services'}
          className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
        >
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{component ? (isAr ? 'العودة لمُجمّع PC' : 'Back to PC Builder') : (isAr ? 'العودة لدليل اللابتوب' : 'Back to Laptop Catalog')}</span>
        </Link>
        <span>/</span>
        <span className="text-[var(--text-primary)]">{itemName}</span>
      </nav>

      {/* Hero Product Header */}
      <section className="grid items-start gap-10 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] lg:col-span-5">
          {((component && component.category !== 'fans' && component.category !== 'accessory') || laptop) && (
            <div role="tablist" aria-label={isAr ? 'وضع العرض' : 'Inspection mode'} className="flex items-center gap-1 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3 py-2">
              <button
                type="button"
                role="tab"
                aria-selected={detailViewMode === 'gallery'}
                onClick={() => setDetailViewMode('gallery')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
                  detailViewMode === 'gallery' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'صور حقيقية' : 'Real Photography'}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={detailViewMode === '3d'}
                onClick={() => setDetailViewMode('3d')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
                  detailViewMode === '3d' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'فحص 3D' : '3D Inspector'}</span>
              </button>
            </div>
          )}

          {laptop && detailViewMode === '3d' ? (
            <Suspense
              fallback={
                <div className="flex h-[360px] items-center justify-center text-xs text-[var(--text-muted)]">
                  {isAr ? 'جاري تحميل العارض 3D...' : 'Loading dedicated 3D model...'}
                </div>
              }
            >
              <LazyLaptop3DShowroom
                laptopId={laptop.id}
                laptopName={laptop.name}
                modelNumber={laptop.modelNumber}
                assetManifest={laptopAssetManifest}
                internalLayout={laptop.internalLayout}
                gallery={laptop.gallery}
                fanCount={laptop.internalLayout?.fanCount ?? laptop.coolingFansCount ?? 1}
                serviceManualUrl={laptop.serviceManualUrl}
                selectedPart={laptopSelectedPart}
                onSelectPart={setLaptopSelectedPart}
                isAr={isAr}
                verifiedHotspots={laptop.verifiedHotspots}
                fallback={
                  <ProductGalleryViewer
                    title={itemName}
                    items={laptop.gallery}
                    isAr={isAr}
                    sourceName={specSourceName}
                    verifiedDate={lastUpdated}
                    manufacturerUrl={manufacturerUrl}
                    studioFallback={{
                      brand: laptop.brand,
                      productFamily: laptop.productFamily,
                      releaseYear: laptop.releaseYear,
                      name: laptop.name,
                      modelNumber: laptop.modelNumber,
                      category: laptop.category,
                      screenInches: laptop.screenInches,
                      cpu: laptop.specs.cpu,
                      gpu: laptop.specs.gpu,
                      fanCount: laptop.internalLayout?.fanCount ?? laptop.coolingFansCount ?? 1,
                      accentColor: laptop.accentColor,
                      chassisColorHex: laptop.chassisColorHex,
                      availableColors: laptop.availableColors,
                    }}
                  />
                }
              />
            </Suspense>
          ) : component && detailViewMode === '3d' && component.category !== 'fans' && component.category !== 'accessory' ? (
            <Suspense
              fallback={
                <div className="flex h-[340px] items-center justify-center text-xs text-[var(--text-muted)]">
                  {isAr ? 'جاري تحميل العارض 3D...' : 'Loading 3D component inspector...'}
                </div>
              }
            >
              <LazyHardwareComponentShowroom
                category={component.category as InspectableCategory}
                name={component.name}
                modelUrl={componentAssetManifest?.assetPath ?? component.modelAssetPath}
                fidelity={component.modelFidelity === 'exact_licensed' ? 'exact_licensed' : 'dimension_approximation'}
                attribution={componentAssetManifest ? `${componentAssetManifest.source} · ${componentAssetManifest.license}` : component.modelAttribution}
                isAr={isAr}
                fallback={
                  <img
                    src={`${baseUrl}${itemImage}`}
                    alt={component.name}
                    className="h-full w-full object-cover"
                  />
                }
              />
            </Suspense>
          ) : component?.category === 'gpu' && component.brand !== 'NVIDIA' ? (
            <div className="flex aspect-[16/11] w-full flex-col justify-between bg-[var(--bg-elevated)] p-6">
              <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                <span>{component.brand}</span>
                <span>{component.specs.releaseYear ?? ''}</span>
              </div>
              <div className="space-y-2">
                <p className="font-display text-2xl font-bold leading-tight text-[var(--text-primary)]">
                  {component.name}
                </p>
                <p dir="ltr" className="text-start font-mono-tech text-xs text-[var(--text-secondary)]">
                  {[
                    component.specs.architecture,
                    component.specs.vramGb ? `${component.specs.vramGb}GB ${component.specs.memoryType ?? ''}`.trim() : null,
                    component.specs.memoryBusBit ? `${component.specs.memoryBusBit}-bit` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                {isAr
                  ? 'تم إخفاء الصورة العامة لتجنب عرض كرت من شركة أخرى — صورة الشركة المصنّعة قيد الإضافة'
                  : 'Reference photo omitted — official manufacturer image pending'}
              </p>
            </div>
          ) : (
            <ProductGalleryViewer
              title={itemName}
              items={
                laptop
                  ? laptop.gallery
                  : [
                      {
                        url: itemImage,
                        angle: 'overview',
                        captionEn: `${itemName} — ${component?.modelFidelity === 'exact_licensed' ? 'reference image + licensed 3D model' : 'reference image + 3D dimension approximation'}.`,
                        captionAr: `${itemName} — ${component?.modelFidelity === 'exact_licensed' ? 'صورة مرجعية + مجسم 3D مرخّص' : 'صورة مرجعية + تقريب أبعاد 3D'}.`,
                        isExactSku: false,
                      },
                    ]
              }
              isAr={isAr}
              photoTypeLabel={
                laptop
                  ? laptop.visualAssetClass === 'photography_only'
                    ? isAr ? 'صور مرجعية فقط' : 'Photography Only'
                    : isAr ? 'صورة فئة + 3D تقريبي' : 'Reference + Approx. 3D'
                  : component?.modelFidelity === 'exact_licensed'
                    ? isAr ? 'مجسم 3D مرخّص' : 'Licensed 3D'
                    : isAr ? 'تقريب أبعاد 3D' : '3D Approx.'
              }
              sourceName={specSourceName}
              sourceNote={laptop ? (isAr ? laptop.photoSourceAr : laptop.photoSourceEn) : undefined}
              verifiedDate={lastUpdated}
              aspectClass="aspect-[16/11]"
              manufacturerUrl={manufacturerUrl}
              studioFallback={
                laptop
                  ? {
                      brand: laptop.brand,
                      name: laptop.name,
                      modelNumber: laptop.modelNumber,
                      category: laptop.category,
                      screenInches: laptop.screenInches,
                      cpu: laptop.specs.cpu,
                      gpu: laptop.specs.gpu,
                      fanCount: laptop.internalLayout?.fanCount ?? laptop.coolingFansCount ?? 1,
                      accentColor: laptop.accentColor,
                    }
                  : undefined
              }
              onJumpTo3DPreset={
                laptop && laptop.visualAssetClass !== 'photography_only'
                  ? (preset) => {
                      dispatchLaptopViewerCommand({ laptopId: laptop.id, tab: '3d', hotspot: preset });
                      navigate('/services');
                    }
                  : undefined
              }
            />
          )}
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p dir={isAr ? 'rtl' : 'ltr'} className="font-mono-tech text-xs font-medium text-[var(--accent-text)]">
                {laptop
                  ? (
                    <>
                      <bdi dir="ltr">{itemBrand}</bdi> · {isAr ? laptop.identifierLabelAr : laptop.identifierLabelEn}{' '}
                      <bdi dir="ltr">{laptop.modelNumber}</bdi>
                    </>
                  )
                  : `${itemBrand} · ${component!.category.toUpperCase()}${component!.specs.architecture ? ` · ${component!.specs.architecture}` : ''}`}
              </p>
              {component?.category === 'gpu' && (
                <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[var(--accent-text)]">
                  {component.specs.formVariant === 'laptop'
                    ? isAr ? 'كرت شاشة لابتوب (Mobile GPU)' : 'Laptop / Mobile GPU'
                    : isAr ? 'كرت شاشة مكتبي (Desktop Add-In Card)' : 'Desktop Add-In Card'}
                </span>
              )}
            </div>
            <SplitHeading as="h1" trigger="mount" className="font-display text-3xl font-bold leading-tight tracking-[-0.03em] sm:text-4xl">
              {itemName}
            </SplitHeading>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {component
                ? isAr ? component.descriptionAr : component.descriptionEn
                : isAr ? laptop!.upgradeabilityAr : laptop!.upgradeabilityEn}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {component ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    requestComponentChange(component.category, component.id);
                    setOwnedPcSlot(component.category, false);
                    navigate('/hardware');
                  }}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  <span>{isAr ? 'أضف إلى تجميعتي' : 'Add to PC Build'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    requestComponentChange(component.category, component.id);
                    setOwnedPcSlot(component.category, true);
                    navigate('/hardware');
                  }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-2 text-xs font-semibold text-[var(--status-success)] transition hover:opacity-90"
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'أملكها بالفعل' : 'Already Own It'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    dispatchLaptopViewerCommand({ laptopId: laptop!.id, tab: 'gallery' });
                    navigate('/services');
                  }}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  <Box className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'فتح في العارض التفاعلي' : 'Open in Interactive Viewer'}</span>
                </button>
                <Link
                  to="/services#service-request"
                  className="inline-flex min-h-10 items-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  {isAr ? 'طلب صيانة / ترقية' : 'Request Support / Upgrade'}
                </Link>
              </>
            )}

            {manufacturerUrl && (
              <a
                href={manufacturerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--accent-text)] hover:underline"
              >
                <span>{isAr ? 'صفحة الشركة المصنّعة' : 'Official Source'}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>

          {/* Pricing honesty box */}
          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
            {effPrice && effPrice.price !== null ? (
              <p className="font-mono-tech font-semibold text-[var(--text-primary)]">
                {`${isAr ? 'آخر سعر موثق' : 'Verified price'}: ${effPrice.price.toLocaleString('en-US')} EGP (${effPrice.kind})`}
              </p>
            ) : (
              <p>
                {isAr
                  ? 'السعر المباشر غير متاح حالياً في هذه البيئة — لا نعرض أسعاراً مختلقة. كما لم تُرفق قياسات Benchmarks موثقة مع إعدادات الاختبار بعد؛ راجع روابط المراجعين الموثوقين بالأسفل.'
                  : 'Live retailer pricing is unavailable in this environment — zero prices are fabricated. Verified benchmark measurements with test settings and sources are not yet attached; see trusted reviewer links below.'}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Verified Specs Index */}
      <section className="space-y-5 border-t border-[var(--hairline)] pt-10">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {isAr ? 'المواصفات الفنية الكاملة' : 'Verified Technical Specifications'}
        </h2>
        <dl className="grid gap-x-10 border-y border-[var(--hairline)] sm:grid-cols-2">
          {specRows.map((row) => (
            <div key={row.label} className="flex flex-col justify-between gap-1 border-b border-[var(--hairline)] py-3.5">
              <dt className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                {row.label}
              </dt>
              <dd dir="ltr" className="text-start text-sm font-medium text-[var(--text-primary)]">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* AI / Video Editing Notes for GPUs */}
        {component && (component.aiSuitabilityEn || component.videoEditingEn) && (
          <div className="grid gap-6 pt-2 sm:grid-cols-2">
            {component.aiSuitabilityEn && (
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4">
                <p className="font-mono-tech text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                  {isAr ? 'ملاءمة الذكاء الاصطناعي (AI)' : 'AI & Local LLM Suitability'}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? component.aiSuitabilityAr : component.aiSuitabilityEn}
                </p>
              </div>
            )}
            {component.videoEditingEn && (
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4">
                <p className="font-mono-tech text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                  {isAr ? 'مونتاج الفيديو والريندر' : 'Video Editing & Encoding'}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? component.videoEditingAr : component.videoEditingEn}
                </p>
              </div>
            )}
          </div>
        )}

        {laptop && laptop.regionalConfigurations.length > 0 && (
          <div className="space-y-3 pt-4">
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {isAr ? 'التكوينات الإقليمية / أرقام الـ SKU المميزة' : 'Distinct Regional / SKU Configurations'}
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              {laptop.regionalConfigurations.map((cfg) => (
                <div
                  key={cfg.sku}
                  className="space-y-2 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--hairline)] pb-2">
                    <span dir="ltr" className="font-mono-tech font-semibold text-[var(--accent-text)]">
                      {cfg.sku}
                    </span>
                    <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {cfg.battery}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {isAr ? cfg.regionNoteAr : cfg.regionNoteEn}
                  </p>
                  <p dir="ltr" className="text-start text-[var(--text-primary)]">
                    {`${cfg.cpu} · ${cfg.gpu} (${cfg.gpuTgp})`}
                  </p>
                  <p dir="ltr" className="text-start text-[var(--text-secondary)]">
                    {`${cfg.ram} · ${cfg.storage} · ${cfg.display}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {laptop && (
          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
              <span>{isAr ? laptop.upgradeabilityAr : laptop.upgradeabilityEn}</span>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
              <span>{isAr ? laptop.warrantyNoteAr : laptop.warrantyNoteEn}</span>
            </div>
          </div>
        )}
      </section>

      {/* Honest Pros & Cons */}
      {pros && cons && (pros.length > 0 || cons.length > 0) && (
        <section className="grid gap-8 border-t border-[var(--hairline)] pt-10 sm:grid-cols-2">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {isAr ? 'نقاط القوة' : 'Strengths'}
            </h2>
            <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
              {pros.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-success)]" aria-hidden="true" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {isAr ? 'ملاحظات وقيود يجب الانتباه لها' : 'Trade-offs & Caveats'}
            </h2>
            <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
              {cons.map((c) => (
                <li key={c} className="flex items-start gap-2">
                  <Minus className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Market-Aware Retailer Links */}
      <section className="space-y-4 border-t border-[var(--hairline)] pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {market === 'eu'
              ? isAr ? 'روابط الشراء في أوروبا (EUR)' : 'European Retailers (EUR)'
              : isAr ? 'روابط الشراء في مصر (EGP)' : 'Egyptian Market Retailers (EGP)'}
          </h2>
          <div className="inline-flex overflow-hidden rounded-lg border border-[var(--hairline-strong)]">
            <button
              type="button"
              aria-pressed={market === 'eg'}
              onClick={() => setMarket('eg', 'EGP')}
              className={`px-3 py-1 font-mono-tech text-[11px] font-semibold transition ${
                market === 'eg' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              EG · EGP
            </button>
            <button
              type="button"
              aria-pressed={market === 'eu'}
              onClick={() => setMarket('eu', 'EUR')}
              className={`px-3 py-1 font-mono-tech text-[11px] font-semibold transition ${
                market === 'eu' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              EU · EUR
            </button>
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {activeRetailers.map((r) => (
            <a
              key={r.id}
              href={r.searchUrlTemplate.replace('{QUERY}', encodeURIComponent(searchQuery))}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              <span>{r.shortName}</span>
              <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {/* Click-to-Load Reviews */}
      <section className="space-y-4 border-t border-[var(--hairline)] pt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {isAr ? 'مراجعات الفيديو' : 'Video Reviews'}
          </h2>
          {laptop && (
            <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
              {laptop.reviewMatchType === 'exact_sku'
                ? isAr ? 'مطابقة SKU دقيقة' : 'Exact SKU match search'
                : isAr ? 'سلسلة / فئة' : 'Series / family search'}
            </span>
          )}
        </div>
        <HardwareReviewsPanel query={searchQuery} isAr={isAr} />
      </section>

      {/* Related Hardware */}
      {relatedItems.length > 0 && (
        <section className="space-y-4 border-t border-[var(--hairline)] pt-10">
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {isAr ? 'بدائل ومنتجات مشابهة' : 'Related Hardware'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {relatedItems.map((rel) => (
              <Link
                key={rel.id}
                to={`/hardware/${rel.id}`}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--accent)]"
              >
                <div className="space-y-1">
                  <p className="font-mono-tech text-[10px] text-[var(--accent-text)]">{rel.brand}</p>
                  <p className="font-display text-sm font-bold text-[var(--text-primary)]">{rel.name}</p>
                </div>
                <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                  {isAr ? 'عرض المواصفات ←' : 'View full specs →'}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
