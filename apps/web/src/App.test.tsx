import { describe, expect, it } from 'vitest';
import { translations } from './lib/i18n.js';
import { buildCanonicalUrl, isIndexableLocation } from './lib/seo.js';
import { isWeakDevice } from './lib/webgl.js';

describe('Web i18n and design system', () => {
  it('provides complete English and Arabic navigation labels', () => {
    expect(translations.en.hero.status).toBe('SYSTEM ONLINE');
    expect(translations.ar.hero.status).toBe('النظام متصل');
    expect(translations.en.nav.home).toBe('Home');
    expect(translations.en.nav.services).toBe('Services');
    expect(translations.ar.nav.home).toBe('الرئيسية');
    expect(translations.ar.nav.services).toBe('الخدمات');
    expect(Object.keys(translations.en.nav)).toEqual(Object.keys(translations.ar.nav));
  });

  it('determines indexability and canonical URLs accurately', () => {
    expect(isIndexableLocation('emadcode.github.io', '/EmadCoderPortfolio/')).toBe(true);
    expect(isIndexableLocation('emadcode.github.io', '/EmadCoderPortfolio/projects')).toBe(true);
    expect(isIndexableLocation('emadcode.github.io', '/EmadCoderPortfolio/preview/')).toBe(false);
    expect(isIndexableLocation('emadcoder.com', '/')).toBe(true);
    expect(isIndexableLocation('www.emadcoder.com', '/about')).toBe(true);
    expect(isIndexableLocation('localhost', '/')).toBe(false);

    expect(buildCanonicalUrl('/')).toBe('https://emadcode.github.io/EmadCoderPortfolio/');
    expect(buildCanonicalUrl('/projects')).toBe(
      'https://emadcode.github.io/EmadCoderPortfolio/projects',
    );
    expect(buildCanonicalUrl('/EmadCoderPortfolio/about')).toBe(
      'https://emadcode.github.io/EmadCoderPortfolio/about',
    );
  });

  it('returns false for isWeakDevice in non-browser test runtime', () => {
    expect(isWeakDevice()).toBe(false);
  });
});
