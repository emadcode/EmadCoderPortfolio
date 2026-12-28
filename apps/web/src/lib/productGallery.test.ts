import { describe, expect, it } from 'vitest';
import type { LaptopGalleryItem } from '@emadcoder/shared';
import { galleryAssetUrl, officialGalleryUrl, primaryLaptopPhoto, verifiedLaptopPhotos } from './productGallery.js';
const photo: LaptopGalleryItem = { url: 'images/laptop.jpg', angle: 'front', captionEn: 'Actual laptop', captionAr: 'صورة الجهاز', isExactSku: false, license: 'CC0-1.0', verificationStatus: 'family_reference' };
describe('verified product galleries', () => {
  it('excludes legacy placeholder renders, unlicensed entries and pending assets', () => {
    expect(verifiedLaptopPhotos([photo, {...photo, url:'images/hardware/laptops/business.jpg'}, {...photo, license: undefined}, {...photo, verificationStatus:'pending'}])).toEqual([photo]);
  });
  it('starts with a real available angle and supports preview base paths', () => {
    expect(primaryLaptopPhoto([photo])).toBe(photo);
    expect(galleryAssetUrl(photo.url, '/EmadCoderPortfolio/preview/')).toBe('/EmadCoderPortfolio/preview/images/laptop.jpg');
    expect(galleryAssetUrl('/api/media/photo', '/preview/')).toBe('/api/media/photo');
  });
  it('links directly to the MSI official gallery', () => expect(officialGalleryUrl('https://www.msi.com/Laptop/Cyborg-15-A13VX')).toContain('/Gallery'));
});
