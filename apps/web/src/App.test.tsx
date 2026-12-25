import { describe, expect, it } from 'vitest';
import { translations } from './lib/i18n.js';

describe('Web i18n and design system', () => {
  it('provides complete English and Arabic navigation labels', () => {
    expect(translations.en.hero.status).toBe('SYSTEM ONLINE');
    expect(translations.ar.hero.status).toBe('النظام متصل');
    expect(Object.keys(translations.en.nav)).toEqual(Object.keys(translations.ar.nav));
  });
});
