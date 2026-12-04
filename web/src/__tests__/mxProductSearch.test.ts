import { describe, expect, it } from 'vitest';
import {
  computeEan13CheckDigit,
  detectStoreFromText,
  extractCandidateBarcodes,
  matchVerifiedMxStaple,
  parseQuantityGrams,
  searchVerifiedMxStaples,
} from '../features/shopping/mxNutritionCatalog';

describe('Compras MX Nutrition Catalog & Parsers', () => {
  it('parses multipacks, liters, and per-kg labels accurately', () => {
    expect(parseQuantityGrams(undefined, 'Bové Barista Leche Deslactosada 6 pzas de 946 ml')).toEqual({
      weightG: 5676,
      isLiquid: true,
      label: '6 × 946 ml',
    });

    expect(parseQuantityGrams(undefined, 'Rollo de Pechuga de Pollo kg')).toEqual({
      weightG: 1000,
      isLiquid: false,
      label: '1 kg',
    });

    expect(parseQuantityGrams('1.5 L', 'Leche Deslactosada Lala')).toEqual({
      weightG: 1500,
      isLiquid: true,
      label: '1.5 L',
    });
  });

  it('converts Chedraui GTIN-14 barcode to valid EAN-13 and extracts image barcode', () => {
    expect(computeEan13CheckDigit('750102055067')).toBe('2');
    const codes = extractCandidateBarcodes(
      '17501020550679',
      'https://chedrauimx.vteximg.com.br/arquivos/ids/79864432/7501020550672_00.jpg'
    );
    expect(codes).toContain('7501020550672');
  });

  it('detects Mexican retail chains from store and brand hints', () => {
    expect(detectStoreFromText('', 'Kirkland Signature')).toBe('costco');
    expect(detectStoreFromText('', 'Great Value')).toBe('walmart');
    expect(detectStoreFromText('', 'Aurrera')).toBe('bodega_aurrera');
    expect(detectStoreFromText('', 'Valley Foods')).toBe('soriana');
    expect(detectStoreFromText('', "Member's Mark")).toBe('sams_club');
  });

  it('matches verified Mexican staples for all quick-search terms including Leche deslactosada', () => {
    const quickTerms = [
      'Leche deslactosada',
      'Cacahuates',
      'Pechuga de pollo',
      'Yogurt griego',
      'Atún en agua',
      'Avena',
      'Queso panela',
    ];
    for (const term of quickTerms) {
      const results = searchVerifiedMxStaples(term);
      expect(results.length).toBeGreaterThan(0);
    }

    const milkMatch = matchVerifiedMxStaple('Leche Deslactosada Lala UHT Cartón 1.5L');
    expect(milkMatch).not.toBeNull();
    expect(milkMatch?.calories100g).toBeGreaterThan(30);
    expect(milkMatch?.protein100g).toBeGreaterThan(2);
  });
});
