import type { EgyptianLaptopProduct, LaptopGalleryItem } from '@emadcoder/shared';
import { hasMatchingPriceIdentifier } from './laptopComparison.js';
import { getLaptopVisualProfile } from './laptopVisuals.js';
import { verifiedLaptopPhotos } from './productGallery.js';

export function studioImages(id: string): LaptopGalleryItem[] {
  return [
    { angle: 'overview', captionEn: 'Original dimensional 3D studio render — exterior is approximate, not a product photograph.', captionAr: 'تصور استوديو ثلاثي الأبعاد مبني على الأبعاد؛ الشكل تقريبي وليس صورة حقيقية.', suffix: '' },
    { angle: 'keyboard', captionEn: 'Illustrative render of keyboard, touchpad and chassis detail; layout and finish may differ by SKU.', captionAr: 'تفاصيل توضيحية للكيبورد ولوحة اللمس والهيكل؛ قد يختلف التوزيع واللون حسب النسخة.', suffix: '-keyboard' },
  ].map(({suffix, ...item}) => ({
    ...item, angle: item.angle as LaptopGalleryItem['angle'],
    url: `images/hardware/studio/${id}${suffix}.webp`, isExactSku: false,
    sourceName: 'Emad Coder · original studio artwork', license: 'Original illustrative artwork',
  }));
}

export function catalogPayload(laptops: EgyptianLaptopProduct[]) {
  return { schemaVersion: 1, purpose: 'Reference catalog; verify SKU, stock, and rights before sale',
    products: laptops.map(lap => ({
      id: lap.id, brand: lap.brand, name: lap.name, modelNumber: lap.modelNumber, category: lap.category, condition: lap.condition,
      specifications: lap.specs, chassis: lap.chassisSpecs, displayInches: lap.screenInches,
      panelDetails: lap.panelDetails, gpuTgp: lap.gpuTgp, ramGb: lap.ramGb, storageGb: lap.storageGb,
      internalDetails: lap.internalDetails, serviceManualUrl: lap.serviceManualUrl, coolingFansCount: lap.coolingFansCount,
      wifiModule: { en: lap.wifiModuleDetailEn, ar: lap.wifiModuleDetailAr }, speakers: { en: lap.speakersDetailEn, ar: lap.speakersDetailAr },
      ssdFormFactor: lap.ssdFormFactor, upgradeWarnings: { en: lap.upgradeWarningsEn, ar: lap.upgradeWarningsAr },
      upgradeSlots: lap.upgradeSlots, verifiedPorts: lap.verifiedPorts ?? [],
      configurations: lap.regionalConfigurations.map((config, index) => ({
        ...config, verifiedPriceEgp: hasMatchingPriceIdentifier(lap, index) ? lap.lowestVerifiedPriceEgp ?? null : null, stock: null,
      })),
      warranty: { en: lap.warrantyNoteEn, ar: lap.warrantyNoteAr },
      images: { photographs: verifiedLaptopPhotos(lap.gallery), referenceRenders: studioImages(lap.id) },
      source: { url: lap.manufacturerUrl, name: lap.specSourceName, verifiedDate: lap.verifiedDate },
      visualAssetClass: lap.visualAssetClass, exteriorReference: getLaptopVisualProfile(lap.id),
      wallpaper: `images/hardware/wallpapers/${lap.id}.webp`,
    })),
  };
}

export function downloadCatalog(laptops: EgyptianLaptopProduct[]) {
  const blob = new Blob([JSON.stringify(catalogPayload(laptops), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'emad-coder-product-catalog.json'; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
