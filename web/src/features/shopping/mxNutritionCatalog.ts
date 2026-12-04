export type StoreChainId =
  | 'bodega_aurrera'
  | 'chedraui'
  | 'walmart'
  | 'soriana'
  | 'heb'
  | 'costco'
  | 'sams_club'
  | 'city_club';

export type StoreFormat = 'supermercado' | 'club_precios';

export interface StoreChainMeta {
  id: StoreChainId;
  name: string;
  format: StoreFormat;
  formatLabel: string;
  brandsHint: string;
  accentColor: string;
  hasOpenPriceApi: boolean;
}

export const MEXICO_STORES: StoreChainMeta[] = [
  {
    id: 'bodega_aurrera',
    name: 'Bodega Aurrera',
    format: 'supermercado',
    formatLabel: 'Supermercado',
    brandsHint: 'Great Value · Aurrera',
    accentColor: '#16A34A',
    hasOpenPriceApi: false,
  },
  {
    id: 'chedraui',
    name: 'Chedraui',
    format: 'supermercado',
    formatLabel: 'Supermercado',
    brandsHint: 'Chedraui · Selecto',
    accentColor: '#EA580C',
    hasOpenPriceApi: true,
  },
  {
    id: 'walmart',
    name: 'Walmart',
    format: 'supermercado',
    formatLabel: 'Supermercado',
    brandsHint: 'Great Value · Marketside',
    accentColor: '#0A84FF',
    hasOpenPriceApi: false,
  },
  {
    id: 'soriana',
    name: 'Soriana',
    format: 'supermercado',
    formatLabel: 'Supermercado',
    brandsHint: 'Precíssimo · Valley Foods',
    accentColor: '#DC2626',
    hasOpenPriceApi: false,
  },
  {
    id: 'heb',
    name: 'H-E-B',
    format: 'supermercado',
    formatLabel: 'Supermercado',
    brandsHint: 'H-E-B · Central Market',
    accentColor: '#E11D48',
    hasOpenPriceApi: false,
  },
  {
    id: 'costco',
    name: 'Costco',
    format: 'club_precios',
    formatLabel: 'Club de Precios',
    brandsHint: 'Kirkland Signature',
    accentColor: '#2563EB',
    hasOpenPriceApi: true,
  },
  {
    id: 'sams_club',
    name: "Sam's Club",
    format: 'club_precios',
    formatLabel: 'Club de Precios',
    brandsHint: "Member's Mark",
    accentColor: '#0284C7',
    hasOpenPriceApi: false,
  },
  {
    id: 'city_club',
    name: 'City Club',
    format: 'club_precios',
    formatLabel: 'Club de Precios',
    brandsHint: "Member's Choice",
    accentColor: '#7C3AED',
    hasOpenPriceApi: false,
  },
];

export const STORE_MAP: Record<StoreChainId, StoreChainMeta> = Object.fromEntries(
  MEXICO_STORES.map((s) => [s.id, s])
) as Record<StoreChainId, StoreChainMeta>;

export const MEXICO_CITIES = [
  'Ciudad de México',
  'Monterrey',
  'Guadalajara',
  'Puebla',
  'Querétaro',
  'Tijuana',
  'Mérida',
  'León',
];

export interface NutritionProfile100 {
  calories100g: number;
  protein100g: number;
  carbs100g: number;
  sugars100g: number;
  fat100g: number;
  satFat100g: number;
  fiber100g: number;
  sodiumMg100g: number;
}

export interface VerifiedMxStaple extends NutritionProfile100 {
  id: string;
  name: string;
  brand: string;
  category: string;
  packageLabel: string;
  packageWeightG: number;
  isLiquid: boolean;
  keywords: string[];
}

export const MX_VERIFIED_STAPLES: VerifiedMxStaple[] = [
  {
    id: 'mx-leche-deslactosada',
    name: 'Leche deslactosada semidescremada UHT',
    brand: 'Lala / Alpura / Marca MX',
    category: 'Lácteos',
    packageLabel: '1 L',
    packageWeightG: 1000,
    isLiquid: true,
    calories100g: 48,
    protein100g: 3.1,
    carbs100g: 4.8,
    sugars100g: 4.8,
    fat100g: 1.8,
    satFat100g: 1.1,
    fiber100g: 0,
    sodiumMg100g: 46,
    keywords: ['leche', 'deslactosada', 'deslactosado', 'sin lactosa', 'lala', 'alpura', 'lacteo'],
  },
  {
    id: 'mx-leche-deslactosada-light',
    name: 'Leche deslactosada light baja en grasa',
    brand: 'Lala / Alpura / Santa Clara',
    category: 'Lácteos',
    packageLabel: '1 L',
    packageWeightG: 1000,
    isLiquid: true,
    calories100g: 38,
    protein100g: 3.2,
    carbs100g: 4.8,
    sugars100g: 4.8,
    fat100g: 0.8,
    satFat100g: 0.5,
    fiber100g: 0,
    sodiumMg100g: 45,
    keywords: ['leche', 'deslactosada', 'light', 'descremada', 'baja en grasa'],
  },
  {
    id: 'mx-leche-entera',
    name: 'Leche entera de vaca ultrapasteurizada',
    brand: 'Lala / Alpura / Santa Clara',
    category: 'Lácteos',
    packageLabel: '1 L',
    packageWeightG: 1000,
    isLiquid: true,
    calories100g: 61,
    protein100g: 3.2,
    carbs100g: 4.8,
    sugars100g: 4.8,
    fat100g: 3.3,
    satFat100g: 2.1,
    fiber100g: 0,
    sodiumMg100g: 44,
    keywords: ['leche', 'entera', 'vaca', 'lala', 'alpura'],
  },
  {
    id: 'mx-leche-almendras',
    name: 'Bebida de almendras sin azúcar añadida',
    brand: 'Silk / Ades / Almond Breeze',
    category: 'Lácteos',
    packageLabel: '946 ml',
    packageWeightG: 946,
    isLiquid: true,
    calories100g: 15,
    protein100g: 0.6,
    carbs100g: 0.3,
    sugars100g: 0,
    fat100g: 1.2,
    satFat100g: 0.1,
    fiber100g: 0.4,
    sodiumMg100g: 60,
    keywords: ['leche', 'bebida', 'almendra', 'almendras', 'vegetal', 'silk', 'ades'],
  },
  {
    id: 'mx-pechuga-pollo',
    name: 'Pechuga de pollo fresca sin hueso ni piel',
    brand: 'Bachoco / Pilgrim’s / Fresco',
    category: 'Aves y Carnes',
    packageLabel: '1 kg',
    packageWeightG: 1000,
    isLiquid: false,
    calories100g: 120,
    protein100g: 22.5,
    carbs100g: 0,
    sugars100g: 0,
    fat100g: 2.6,
    satFat100g: 0.7,
    fiber100g: 0,
    sodiumMg100g: 65,
    keywords: ['pechuga', 'pollo', 'filete', 'milanesa', 'bachoco', 'pilgrims'],
  },
  {
    id: 'mx-yogurt-griego',
    name: 'Yogurt griego natural sin azúcar 0% grasa',
    brand: 'Oikos / Chobani / Fage / Yoplait',
    category: 'Lácteos',
    packageLabel: '900 g',
    packageWeightG: 900,
    isLiquid: false,
    calories100g: 59,
    protein100g: 10.2,
    carbs100g: 3.6,
    sugars100g: 3.2,
    fat100g: 0.4,
    satFat100g: 0.2,
    fiber100g: 0,
    sodiumMg100g: 36,
    keywords: ['yogurt', 'yogur', 'griego', 'oikos', 'fage', 'chobani', 'yoplait'],
  },
  {
    id: 'mx-atun-agua',
    name: 'Atún aleta amarilla en agua (lata / pouch)',
    brand: 'Dolores / Tuny / Herdez',
    category: 'Pescados y Mariscos',
    packageLabel: '140 g',
    packageWeightG: 140,
    isLiquid: false,
    calories100g: 116,
    protein100g: 26,
    carbs100g: 0,
    sugars100g: 0,
    fat100g: 1,
    satFat100g: 0.2,
    fiber100g: 0,
    sodiumMg100g: 280,
    keywords: ['atun', 'agua', 'dolores', 'tuny', 'herdez', 'aleta', 'lata'],
  },
  {
    id: 'mx-atun-aceite',
    name: 'Atún en aceite vegetal (lata)',
    brand: 'Dolores / Tuny',
    category: 'Pescados y Mariscos',
    packageLabel: '140 g',
    packageWeightG: 140,
    isLiquid: false,
    calories100g: 198,
    protein100g: 25,
    carbs100g: 0,
    sugars100g: 0,
    fat100g: 10.5,
    satFat100g: 1.8,
    fiber100g: 0,
    sodiumMg100g: 310,
    keywords: ['atun', 'aceite', 'dolores', 'tuny'],
  },
  {
    id: 'mx-avena-hojuelas',
    name: 'Avena en hojuelas de grano entero',
    brand: 'Quaker / Granvita / Rivero',
    category: 'Cereales y Granos',
    packageLabel: '1 kg',
    packageWeightG: 1000,
    isLiquid: false,
    calories100g: 389,
    protein100g: 16.9,
    carbs100g: 66.3,
    sugars100g: 1,
    fat100g: 6.9,
    satFat100g: 1.2,
    fiber100g: 10.6,
    sodiumMg100g: 2,
    keywords: ['avena', 'hojuelas', 'quaker', 'granvita', 'integral', 'harina de avena'],
  },
  {
    id: 'mx-queso-panela',
    name: 'Queso panela fresco',
    brand: 'Lala / Esmeralda / Los Volcanes / NocheBuena',
    category: 'Lácteos y Quesos',
    packageLabel: '400 g',
    packageWeightG: 400,
    isLiquid: false,
    calories100g: 180,
    protein100g: 18,
    carbs100g: 3,
    sugars100g: 2.5,
    fat100g: 10.5,
    satFat100g: 6.2,
    fiber100g: 0,
    sodiumMg100g: 340,
    keywords: ['queso', 'panela', 'esmeralda', 'nochebuena', 'covadonga', 'fresco'],
  },
  {
    id: 'mx-queso-cottage',
    name: 'Queso cottage bajo en grasa',
    brand: 'Lala / LynCott',
    category: 'Lácteos y Quesos',
    packageLabel: '400 g',
    packageWeightG: 400,
    isLiquid: false,
    calories100g: 82,
    protein100g: 12.4,
    carbs100g: 3.4,
    sugars100g: 2.8,
    fat100g: 1.8,
    satFat100g: 1.1,
    fiber100g: 0,
    sodiumMg100g: 320,
    keywords: ['queso', 'cottage', 'requeson', 'lyncott'],
  },
  {
    id: 'mx-cacahuates-naturales',
    name: 'Cacahuates tostados naturales sin sal añadida',
    brand: 'Mafer / Nishikawa / Marca MX',
    category: 'Frutos Secos',
    packageLabel: '400 g',
    packageWeightG: 400,
    isLiquid: false,
    calories100g: 567,
    protein100g: 25.8,
    carbs100g: 16.1,
    sugars100g: 4.7,
    fat100g: 49.2,
    satFat100g: 6.8,
    fiber100g: 8.5,
    sodiumMg100g: 18,
    keywords: ['cacahuate', 'cacahuates', 'mani', 'mafer', 'tostado', 'japones', 'salado'],
  },
  {
    id: 'mx-crema-cacahuate',
    name: 'Crema de cacahuate natural',
    brand: 'Kirkland / Jif / Member’s Mark',
    category: 'Grasas Saludables',
    packageLabel: '500 g',
    packageWeightG: 500,
    isLiquid: false,
    calories100g: 588,
    protein100g: 25,
    carbs100g: 20,
    sugars100g: 6,
    fat100g: 50,
    satFat100g: 10,
    fiber100g: 6,
    sodiumMg100g: 240,
    keywords: ['crema', 'mantequilla', 'cacahuate', 'peanut butter'],
  },
  {
    id: 'mx-huevo-blanco',
    name: 'Huevo blanco / rojo fresco',
    brand: 'San Juan / Bachoco / El Calvario',
    category: 'Huevos',
    packageLabel: '18 piezas (~1.08 kg)',
    packageWeightG: 1080,
    isLiquid: false,
    calories100g: 143,
    protein100g: 12.6,
    carbs100g: 0.7,
    sugars100g: 0.4,
    fat100g: 9.5,
    satFat100g: 3.1,
    fiber100g: 0,
    sodiumMg100g: 142,
    keywords: ['huevo', 'huevos', 'blanquillo', 'san juan', 'el calvario'],
  },
  {
    id: 'mx-claras-huevo',
    name: 'Claras de huevo líquidas pasteurizadas',
    brand: 'San Juan / Ovowhite',
    category: 'Huevos',
    packageLabel: '500 g',
    packageWeightG: 500,
    isLiquid: true,
    calories100g: 52,
    protein100g: 11,
    carbs100g: 0.7,
    sugars100g: 0.7,
    fat100g: 0.2,
    satFat100g: 0,
    fiber100g: 0,
    sodiumMg100g: 166,
    keywords: ['clara', 'claras', 'huevo', 'pasteurizadas', 'san juan'],
  },
  {
    id: 'mx-arroz-super-extra',
    name: 'Arroz blanco súper extra',
    brand: 'Verde Valle / Morelos / SOS',
    category: 'Cereales y Granos',
    packageLabel: '900 g',
    packageWeightG: 900,
    isLiquid: false,
    calories100g: 360,
    protein100g: 7,
    carbs100g: 79,
    sugars100g: 0.2,
    fat100g: 0.7,
    satFat100g: 0.2,
    fiber100g: 1.3,
    sodiumMg100g: 5,
    keywords: ['arroz', 'verde valle', 'morelos', 'integral', 'blanco'],
  },
  {
    id: 'mx-frijoles-negros',
    name: 'Frijol negro / pinto (bolsa o cocido)',
    brand: 'Verde Valle / Isadora / La Sierra',
    category: 'Legumbres',
    packageLabel: '900 g',
    packageWeightG: 900,
    isLiquid: false,
    calories100g: 132,
    protein100g: 8.9,
    carbs100g: 23.7,
    sugars100g: 0.3,
    fat100g: 0.5,
    satFat100g: 0.1,
    fiber100g: 8.7,
    sodiumMg100g: 180,
    keywords: ['frijol', 'frijoles', 'negro', 'negros', 'bayos', 'isadora', 'verde valle'],
  },
  {
    id: 'mx-tortilla-maiz',
    name: 'Tortilla de maíz nixtamalizado',
    brand: 'Tortillería / Milpa Real',
    category: 'Cereales y Granos',
    packageLabel: '1 kg',
    packageWeightG: 1000,
    isLiquid: false,
    calories100g: 218,
    protein100g: 5.7,
    carbs100g: 45,
    sugars100g: 0.8,
    fat100g: 2.8,
    satFat100g: 0.4,
    fiber100g: 6.3,
    sodiumMg100g: 45,
    keywords: ['tortilla', 'maiz', 'milpa real', 'nixtamal'],
  },
  {
    id: 'mx-pan-integral',
    name: 'Pan de caja 100% integral / multigrano',
    brand: 'Bimbo / Oroweat / Wonder',
    category: 'Panadería',
    packageLabel: '680 g',
    packageWeightG: 680,
    isLiquid: false,
    calories100g: 247,
    protein100g: 11.5,
    carbs100g: 42,
    sugars100g: 4.5,
    fat100g: 3.5,
    satFat100g: 0.7,
    fiber100g: 6.8,
    sodiumMg100g: 390,
    keywords: ['pan', 'integral', 'bimbo', 'oroweat', 'cero cero', 'tostado'],
  },
  {
    id: 'mx-carne-molida-res',
    name: 'Carne molida de res magra 90/10',
    brand: 'SuKarne / Carnicería MX',
    category: 'Carnes',
    packageLabel: '500 g',
    packageWeightG: 500,
    isLiquid: false,
    calories100g: 176,
    protein100g: 20,
    carbs100g: 0,
    sugars100g: 0,
    fat100g: 10,
    satFat100g: 4,
    fiber100g: 0,
    sodiumMg100g: 68,
    keywords: ['carne', 'molida', 'res', 'bistec', 'arrachera', 'sukarne'],
  },
  {
    id: 'mx-salmon-filete',
    name: 'Filete de salmón congelado o fresco',
    brand: 'Kirkland / Dolores / Pescadería MX',
    category: 'Pescados y Mariscos',
    packageLabel: '500 g',
    packageWeightG: 500,
    isLiquid: false,
    calories100g: 206,
    protein100g: 20.4,
    carbs100g: 0,
    sugars100g: 0,
    fat100g: 13.4,
    satFat100g: 3.1,
    fiber100g: 0,
    sodiumMg100g: 59,
    keywords: ['salmon', 'filete', 'pescado', 'tilapia'],
  },
  {
    id: 'mx-jamon-pechuga-pavo',
    name: 'Jamón de pechuga de pavo',
    brand: 'FUD / San Rafael / Zwan / Kir',
    category: 'Salchichonería',
    packageLabel: '250 g',
    packageWeightG: 250,
    isLiquid: false,
    calories100g: 98,
    protein100g: 16.5,
    carbs100g: 3.5,
    sugars100g: 1.5,
    fat100g: 1.8,
    satFat100g: 0.6,
    fiber100g: 0,
    sodiumMg100g: 780,
    keywords: ['jamon', 'pavo', 'pechuga', 'fud', 'san rafael', 'zwan'],
  },
  {
    id: 'mx-aguacate-hass',
    name: 'Aguacate Hass fresco',
    brand: 'Producto Fresco MX',
    category: 'Frutas y Verduras',
    packageLabel: '1 kg',
    packageWeightG: 1000,
    isLiquid: false,
    calories100g: 160,
    protein100g: 2,
    carbs100g: 8.5,
    sugars100g: 0.7,
    fat100g: 14.7,
    satFat100g: 2.1,
    fiber100g: 6.7,
    sodiumMg100g: 7,
    keywords: ['aguacate', 'hass', 'palta'],
  },
  {
    id: 'mx-aceite-oliva',
    name: 'Aceite de oliva extra virgen',
    brand: 'Carbonell / Oli de Nutrioli / Borges',
    category: 'Aceites',
    packageLabel: '500 ml',
    packageWeightG: 500,
    isLiquid: true,
    calories100g: 884,
    protein100g: 0,
    carbs100g: 0,
    sugars100g: 0,
    fat100g: 100,
    satFat100g: 14,
    fiber100g: 0,
    sodiumMg100g: 0,
    keywords: ['aceite', 'oliva', 'extra virgen', 'carbonell', 'nutrioli'],
  },
  {
    id: 'mx-platano-tabasco',
    name: 'Plátano Tabasco / Chiapas',
    brand: 'Producto Fresco MX',
    category: 'Frutas y Verduras',
    packageLabel: '1 kg',
    packageWeightG: 1000,
    isLiquid: false,
    calories100g: 89,
    protein100g: 1.1,
    carbs100g: 22.8,
    sugars100g: 12.2,
    fat100g: 0.3,
    satFat100g: 0.1,
    fiber100g: 2.6,
    sodiumMg100g: 1,
    keywords: ['platano', 'banana', 'tabasco', 'dominico'],
  },
  {
    id: 'mx-almendras-naturales',
    name: 'Almendras enteras naturales',
    brand: 'Kirkland / Verde Valle / Mafer',
    category: 'Frutos Secos',
    packageLabel: '500 g',
    packageWeightG: 500,
    isLiquid: false,
    calories100g: 579,
    protein100g: 21.2,
    carbs100g: 21.6,
    sugars100g: 4.4,
    fat100g: 49.9,
    satFat100g: 3.8,
    fiber100g: 12.5,
    sodiumMg100g: 1,
    keywords: ['almendra', 'almendras', 'nuez', 'nueces'],
  },
  {
    id: 'mx-whey-protein',
    name: 'Proteína Whey en polvo',
    brand: 'Optimum Nutrition / Birdman / MuscleTech',
    category: 'Suplementos',
    packageLabel: '900 g',
    packageWeightG: 900,
    isLiquid: false,
    calories100g: 375,
    protein100g: 78,
    carbs100g: 7,
    sugars100g: 3,
    fat100g: 3.5,
    satFat100g: 1.5,
    fiber100g: 1,
    sodiumMg100g: 260,
    keywords: ['proteina', 'whey', 'suplemento', 'birdman', 'isolate', 'gold standard'],
  },
];

export function normalizeSearchText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeSearchText(text: string): string[] {
  return normalizeSearchText(text)
    .split(' ')
    .filter((t) => t.length >= 2 && !['de', 'en', 'con', 'sin', 'para', 'por', 'la', 'el', 'los', 'las', 'un', 'una'].includes(t));
}

const LIQUID_HINT_REGEX =
  /\b(leche|bebida|jugo|néctar|nectar|agua|refresco|soda|caldo|aceite|vinagre|claras\s+líquidas|claras\s+liquidas|kéfir|kefir|bebible)\b/i;

export function parseQuantityGrams(
  quantityStr: string | undefined,
  nameFallback?: string
): {
  weightG: number;
  isLiquid: boolean;
  label: string;
} {
  const combined = `${quantityStr || ''} ${nameFallback || ''}`.trim();
  const hasLiquidHint = LIQUID_HINT_REGEX.test(combined);

  // Multipacks: "6 pzas de 946 ml", "12 x 140 g", "4 pack 250 ml"
  const multi = combined.match(
    /(\d+)\s*(?:pzas?|pz|piezas?|pack|paq|pqs|x|×)\s*(?:de\s*)?(\d+(?:[.,]\d+)?)\s*(kg|kilo|kilos|g|gr|grs|gramos|l|lt|lts|litro|litros|ml)\b/i
  );
  if (multi) {
    const count = Math.max(1, parseInt(multi[1], 10));
    const singleVal = parseFloat(multi[2].replace(',', '.'));
    const unit = multi[3].toLowerCase();
    if (unit.startsWith('k')) {
      const totalG = Math.round(count * singleVal * 1000);
      return { weightG: totalG, isLiquid: false, label: `${count} × ${singleVal} kg` };
    }
    if (unit.startsWith('g')) {
      const totalG = Math.round(count * singleVal);
      return { weightG: totalG, isLiquid: false, label: `${count} × ${Math.round(singleVal)} g` };
    }
    if (unit === 'ml') {
      const totalMl = Math.round(count * singleVal);
      return { weightG: totalMl, isLiquid: true, label: `${count} × ${Math.round(singleVal)} ml` };
    }
    const totalMl = Math.round(count * singleVal * 1000);
    return { weightG: totalMl, isLiquid: true, label: `${count} × ${singleVal} L` };
  }

  const kg = combined.match(/(\d+(?:[.,]\d+)?)\s*(kg|kilo|kilos)\b/i);
  if (kg) {
    const val = parseFloat(kg[1].replace(',', '.'));
    return { weightG: Math.round(val * 1000), isLiquid: false, label: `${val} kg` };
  }

  // "Rollo de Pechuga de Pollo kg" / "Pechuga de pollo por kg"
  if (/\b(?:por\s*)?kg\b/i.test(combined)) {
    return { weightG: 1000, isLiquid: false, label: '1 kg' };
  }

  const g = combined.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|grs|gramos)\b/i);
  if (g) {
    const val = parseFloat(g[1].replace(',', '.'));
    return { weightG: Math.round(val), isLiquid: false, label: `${Math.round(val)} g` };
  }

  const ml = combined.match(/(\d+(?:[.,]\d+)?)\s*ml\b/i);
  if (ml) {
    const val = parseFloat(ml[1].replace(',', '.'));
    return { weightG: Math.round(val), isLiquid: true, label: `${Math.round(val)} ml` };
  }

  const l = combined.match(/(\d+(?:[.,]\d+)?)\s*(l|lt|lts|litro|litros)\b/i);
  if (l) {
    const val = parseFloat(l[1].replace(',', '.'));
    return { weightG: Math.round(val * 1000), isLiquid: true, label: `${val} L` };
  }

  return {
    weightG: hasLiquidHint ? 1000 : 250,
    isLiquid: hasLiquidHint,
    label: (quantityStr || '').trim() || (hasLiquidHint ? '1 L (ref.)' : '250 g (ref.)'),
  };
}

export function detectStoreFromText(
  sourceText: string,
  brandsText = '',
  urlText = ''
): StoreChainId | null {
  const hay = `${sourceText} ${brandsText} ${urlText}`.toLowerCase();
  if (/costco|kirkland/.test(hay)) return 'costco';
  if (/sam'?s|sams\.com|member'?s\s*mark|members\s*mark/.test(hay)) return 'sams_club';
  if (/city\s*club|cityclub|member'?s\s*choice/.test(hay)) return 'city_club';
  if (/bodega\s*aurrera|aurrera/.test(hay)) return 'bodega_aurrera';
  if (/chedraui|selecto/.test(hay)) return 'chedraui';
  if (/soriana|prec[ií]ssimo|precissimo|valley\s*foods/.test(hay)) return 'soriana';
  if (/h[\s-]*e[\s-]*b|heb\.com|central\s*market/.test(hay)) return 'heb';
  if (/walmart|great\s*value|marketside/.test(hay)) return 'walmart';
  return null;
}

/** Calcula dígito verificador EAN-13 sobre 12 dígitos */
export function computeEan13CheckDigit(body12: string): string {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(body12[i], 10);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  return String((10 - (sum % 10)) % 10);
}

/** Extrae posibles códigos EAN-13 a partir del campo `ean` de VTEX o la URL de imagen */
export function extractCandidateBarcodes(rawEan?: string | null, imageUrl?: string | null): string[] {
  const candidates = new Set<string>();
  const cleanEan = String(rawEan || '').replace(/\D/g, '');
  if (cleanEan.length >= 8 && cleanEan.length <= 13) {
    candidates.add(cleanEan);
  } else if (cleanEan.length === 14) {
    // GTIN-14 -> EAN-13 (dígitos 1..12 + dígito verificador recalculado)
    const body12 = cleanEan.slice(1, 13);
    candidates.add(`${body12}${computeEan13CheckDigit(body12)}`);
    candidates.add(cleanEan);
  }
  if (imageUrl) {
    const imgMatch = imageUrl.match(/\/(\d{12,13})(?:_|[-.]|\b)/);
    if (imgMatch) {
      candidates.add(imgMatch[1]);
    }
  }
  return Array.from(candidates);
}

export function scoreMatchAgainstTokens(queryTokens: string[], targetText: string): number {
  if (queryTokens.length === 0) return 0;
  const norm = normalizeSearchText(targetText);
  let score = 0;
  for (const token of queryTokens) {
    if (norm.includes(token)) {
      score += 1;
    }
  }
  return score / queryTokens.length;
}

export function matchVerifiedMxStaple(text: string): VerifiedMxStaple | null {
  const tokens = tokenizeSearchText(text);
  const norm = normalizeSearchText(text);
  if (!norm) return null;

  let best: VerifiedMxStaple | null = null;
  let bestScore = 0;

  for (const staple of MX_VERIFIED_STAPLES) {
    const hay = `${staple.name} ${staple.keywords.join(' ')}`;
    const hayNorm = normalizeSearchText(hay);

    let score = 0;
    for (const t of tokens) {
      if (hayNorm.includes(t)) score += 2;
    }
    for (const kw of staple.keywords) {
      const kwNorm = normalizeSearchText(kw);
      if (norm.includes(kwNorm)) score += kwNorm.includes(' ') ? 3 : 1.5;
    }

    if (score > bestScore) {
      bestScore = score;
      best = staple;
    }
  }

  return bestScore >= 2 ? best : null;
}

export function searchVerifiedMxStaples(query: string): VerifiedMxStaple[] {
  const tokens = tokenizeSearchText(query);
  const norm = normalizeSearchText(query);
  if (!norm || tokens.length === 0) return [];

  const scored = MX_VERIFIED_STAPLES.map((staple) => {
    const hayNorm = normalizeSearchText(`${staple.name} ${staple.brand} ${staple.keywords.join(' ')}`);
    let hits = 0;
    for (const t of tokens) {
      if (hayNorm.includes(t)) hits += 1;
    }
    const exactBoost = hayNorm.includes(norm) ? 1.5 : 0;
    return { staple, score: hits / tokens.length + exactBoost, hits };
  })
    .filter((x) => x.hits >= 1 && (tokens.length === 1 || x.score >= 0.5))
    .sort((a, b) => b.score - a.score);

  return scored.map((x) => x.staple);
}
