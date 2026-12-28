import type { LaptopGalleryItem } from '@emadcoder/shared';

/** Old generic category renders were never photographs of the selected laptop. */
const LEGACY_RENDER_PATHS = new Set([
  'images/hardware/laptops/business.jpg',
  'images/hardware/laptops/thin-light.jpg',
  'images/hardware/laptops/gaming.jpg',
  'images/hardware/laptops/workstation.jpg',
]);

export function verifiedLaptopPhotos(items: LaptopGalleryItem[]): LaptopGalleryItem[] {
  return items.filter((item) =>
    Boolean(item.url && item.license?.trim()) &&
    item.verificationStatus !== 'pending' &&
    !LEGACY_RENDER_PATHS.has(item.url.replace(/^\//, '')) &&
    !/\brender\b|\billustration\b|\bschematic\b/i.test(item.captionEn)
  );
}

export function primaryLaptopPhoto(items: LaptopGalleryItem[]): LaptopGalleryItem | undefined {
  const photos = verifiedLaptopPhotos(items);
  return photos.find((item) => item.angle === 'overview') ?? photos[0];
}

export function galleryAssetUrl(url: string, base: string): string {
  return /^https:\/\//i.test(url) || url.startsWith('/api/')
    ? url : `${base}${url.replace(/^\//, '')}`;
}

export function officialGalleryUrl(url: string): string {
  return url === 'https://www.msi.com/Laptop/Cyborg-15-A13VX'
    ? `${url}/Gallery` : url;
}
