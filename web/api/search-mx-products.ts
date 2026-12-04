import {
  detectStoreFromText,
  extractCandidateBarcodes,
  matchVerifiedMxStaple,
  normalizeSearchText,
  parseQuantityGrams,
  scoreMatchAgainstTokens,
  searchVerifiedMxStaples,
  STORE_MAP,
  tokenizeSearchText,
  type NutritionProfile100,
  type StoreChainId,
  type StoreFormat,
} from '../src/features/shopping/mxNutritionCatalog.js';

interface LiveMxProductResult extends NutritionProfile100 {
  id: string;
  name: string;
  brand: string;
  storeChain: StoreChainId;
  storeName: string;
  storeFormat: StoreFormat;
  category: string;
  packageLabel: string;
  packageWeightG: number;
  isLiquid: boolean;
  priceMxn: number | null;
  priceSource: 'live_api' | 'openfoodfacts_only' | 'user_manual';
  productUrl: string | null;
  imageUrl: string | null;
  fetchedAt: string;
  nutritionSource: 'openfoodfacts_mx' | 'verified_foods' | 'estimated' | 'unverified';
}

interface OffDetailedProduct {
  code: string;
  name: string;
  brand: string;
  quantity: string;
  stores: string;
  imageUrl: string | null;
  productUrl: string | null;
  countries: string[];
  nutrition: NutritionProfile100;
  hasNutrition: boolean;
}

interface StoreCandidate {
  id: string;
  name: string;
  brand: string;
  storeChain: 'chedraui' | 'costco';
  priceMxn: number;
  productUrl: string | null;
  imageUrl: string | null;
  barcodes: string[];
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const NON_FOOD_CATEGORY_REGEX =
  /mascotas|perros|gatos|higiene|belleza|cuidado\s*personal|salud\s*y\s*belleza|farmacia|beb[eé]s|pa[nñ]ales|limpieza|hogar|electr[oó]nica|juguetes|ropa|papeler[ií]a|ferreter[ií]a|automotriz|jard[ií]n|vinos\s*y\s*licores|cervezas|destilados/i;

const FOOD_CATEGORY_REGEX =
  /supermercado|despensa|l[aá]cteos|carnes|aves|pescados|mariscos|frutas|verduras|panader[ií]a|salchichoner[ií]a|congelados|refrigerados|bebidas|alimentos|abarrotes|org[aá]nicos|grocery|cereales|botanas|snacks/i;

const NON_FOOD_NAME_REGEX =
  /\b(perro|perros|gato|gatos|mascota|mascotas|croqueta|croquetas|deshidratado\s+para|crema\s+facial|suero\s+facial|s[eé]rum|dermabsolu|hyaluron|shampoo|acondicionador|detergente|suavizante|cloro|desodorante|jab[oó]n\s+corporal|pasta\s+dental|cepillo|pa[nñ]al|toalla\s+sanitaria|juguete)\b/i;

const NATIONAL_MX_BRAND_REGEX =
  /\b(lala|alpura|santa\s*clara|san\s*marcos|lyncott|oikos|fage|chobani|yoplait|danone|activia|quaker|granvita|dolores|tuny|herdez|mafer|bimbo|oroweat|san\s*juan|bachoco|verde\s*valle|isadora|la\s*sierra|silk|ades|nutrioli|fud|zwan|esmeralda|nochebuena|covadonga)\b/i;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 's-maxage=900, stale-while-revalidate=1800',
    },
  });
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function cleanBrand(raw: unknown): string {
  const str = Array.isArray(raw) ? raw.join(', ') : String(raw || '');
  const cleaned = str
    .split(',')
    .map((part) => part.replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' · ');
  return cleaned || 'Marca México';
}

function parseMxnPrice(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw * 100) / 100;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(/,/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 100) / 100 : null;
}

function extractNutritionFromOff(nutRaw: unknown): { nutrition: NutritionProfile100; hasNutrition: boolean } {
  const nut = (nutRaw as Record<string, number | undefined>) || {};
  let kcal = nut['energy-kcal_100g'] ?? nut['energy-kcal'];
  if (kcal === undefined && nut['energy_100g']) {
    kcal = nut['energy_100g'] / 4.184;
  }
  const calories100g = Math.max(0, Math.round(kcal || 0));
  const protein100g = Math.max(0, Math.round((nut['proteins_100g'] ?? nut['proteins'] ?? 0) * 10) / 10);
  const carbs100g = Math.max(0, Math.round((nut['carbohydrates_100g'] ?? nut['carbohydrates'] ?? 0) * 10) / 10);
  const sugars100g = Math.max(0, Math.round((nut['sugars_100g'] ?? nut['sugars'] ?? 0) * 10) / 10);
  const fat100g = Math.max(0, Math.round((nut['fat_100g'] ?? nut['fat'] ?? 0) * 10) / 10);
  const satFat100g = Math.max(0, Math.round((nut['saturated-fat_100g'] ?? nut['saturated-fat'] ?? 0) * 10) / 10);
  const fiber100g = Math.max(0, Math.round((nut['fiber_100g'] ?? nut['fiber'] ?? 0) * 10) / 10);
  const sodiumG = nut['sodium_100g'] ?? (nut['salt_100g'] ? nut['salt_100g'] / 2.5 : 0);
  const sodiumMg100g = Math.max(0, Math.round(sodiumG * 1000));

  const hasNutrition = calories100g > 0 || protein100g > 0 || carbs100g > 0 || fat100g > 0;
  return {
    nutrition: {
      calories100g,
      protein100g,
      carbs100g,
      sugars100g,
      fat100g,
      satFat100g,
      fiber100g,
      sodiumMg100g,
    },
    hasNutrition,
  };
}

async function fetchChedrauiCandidates(query: string): Promise<StoreCandidate[]> {
  try {
    const url = `https://www.chedraui.com.mx/api/catalog_system/pub/products/search?ft=${encodeURIComponent(query)}&_from=0&_to=11`;
    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'FitLifePlusMX/2.0',
        },
      },
      4500
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    const out: StoreCandidate[] = [];
    for (const item of data as Record<string, unknown>[]) {
      const name = String(item.productName || '').trim();
      if (!name || NON_FOOD_NAME_REGEX.test(name)) continue;

      const cats = Array.isArray(item.categories) ? item.categories.map(String) : [];
      const catText = cats.join(' ');
      if (catText && NON_FOOD_CATEGORY_REGEX.test(catText)) continue;
      if (catText && !FOOD_CATEGORY_REGEX.test(catText)) continue;

      const skus = Array.isArray(item.items) ? (item.items as Record<string, unknown>[]) : [];
      const sku = skus[0];
      if (!sku) continue;

      const sellers = Array.isArray(sku.sellers) ? (sku.sellers as Record<string, unknown>[]) : [];
      const offer = (sellers[0]?.commertialOffer as Record<string, unknown>) || {};
      const price = parseMxnPrice(offer.Price ?? offer.SpotPrice ?? offer.ListPrice);
      if (price === null) continue;

      const imgs = Array.isArray(sku.images) ? (sku.images as Record<string, unknown>[]) : [];
      const imageUrl = imgs[0]?.imageUrl ? String(imgs[0].imageUrl) : null;
      const ean = sku.ean ? String(sku.ean) : null;

      out.push({
        id: `chedraui-${String(item.productId || out.length)}`,
        name,
        brand: String(item.brand || 'Chedraui').trim(),
        storeChain: 'chedraui',
        priceMxn: price,
        productUrl: item.link ? String(item.link) : null,
        imageUrl,
        barcodes: extractCandidateBarcodes(ean, imageUrl),
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchCostcoCandidates(query: string): Promise<StoreCandidate[]> {
  try {
    const url = `https://www.costco.com.mx/rest/v2/mexico/products/search?query=${encodeURIComponent(query)}&pageSize=12`;
    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; FitLifePlusMX/2.0)',
        },
      },
      4500
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Record<string, unknown>;
    const products = Array.isArray(data?.products) ? (data.products as Record<string, unknown>[]) : [];

    const out: StoreCandidate[] = [];
    for (const p of products) {
      const name = String(p.name || '').trim();
      const relUrl = String(p.url || '').trim();
      if (!name || NON_FOOD_NAME_REGEX.test(name)) continue;

      const lowerUrl = relUrl.toLowerCase();
      if (NON_FOOD_CATEGORY_REGEX.test(lowerUrl)) continue;
      if (!lowerUrl.includes('/grocery/') && !lowerUrl.includes('/abarrotes/') && !lowerUrl.includes('/alimentos/')) {
        continue;
      }

      const priceObj = (p.price as Record<string, unknown>) || {};
      const price = parseMxnPrice(priceObj.value ?? priceObj.formattedValue);
      if (price === null) continue;

      const imgs = Array.isArray(p.images) ? (p.images as Record<string, unknown>[]) : [];
      const rawImg = imgs[0]?.url ? String(imgs[0].url) : '';
      const imageUrl = rawImg
        ? rawImg.startsWith('http')
          ? rawImg
          : `https://www.costco.com.mx${rawImg}`
        : null;

      out.push({
        id: `costco-${String(p.code || out.length)}`,
        name,
        brand: name.toLowerCase().includes('kirkland') ? 'Kirkland Signature' : 'Costco MX',
        storeChain: 'costco',
        priceMxn: price,
        productUrl: relUrl ? `https://www.costco.com.mx${relUrl}` : null,
        imageUrl,
        barcodes: [],
      });
    }
    return out;
  } catch {
    return [];
  }
}

interface OffSearchHit {
  code: string;
  product_name?: string;
  product_name_es?: string;
  brands?: string[] | string;
  quantity?: string;
  countries?: string[];
  image_front_small_url?: string;
  image_url?: string;
}

async function searchOpenFoodFactsHits(query: string, storeChain: 'all' | StoreChainId): Promise<OffSearchHit[]> {
  try {
    const url = new URL('https://search.openfoodfacts.org/search');
    url.searchParams.set('q', query);
    url.searchParams.set('langs', 'es');
    url.searchParams.set('page_size', '18');
    url.searchParams.set(
      'fields',
      'code,product_name,product_name_es,brands,quantity,countries,image_front_small_url,image_url'
    );

    const res = await fetchWithTimeout(
      url.toString(),
      { headers: { 'User-Agent': 'FitLifePlusMX/2.0 (contacto@fitlifeplus.mx)' } },
      4500
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Record<string, unknown>;
    const hits = Array.isArray(data?.hits) ? (data.hits as OffSearchHit[]) : [];
    const tokens = tokenizeSearchText(query);

    return hits
      .filter((h) => h.code && (h.product_name_es || h.product_name))
      .sort((a, b) => {
        const aMx = (a.countries || []).includes('en:mexico') ? 0 : 1;
        const bMx = (b.countries || []).includes('en:mexico') ? 0 : 1;
        if (aMx !== bMx) return aMx - bMx;

        const a750 = String(a.code).startsWith('750') ? 0 : 1;
        const b750 = String(b.code).startsWith('750') ? 0 : 1;
        if (a750 !== b750) return a750 - b750;

        if (storeChain !== 'all') {
          const aMatch = detectStoreFromText('', cleanBrand(a.brands)) === storeChain ? 0 : 1;
          const bMatch = detectStoreFromText('', cleanBrand(b.brands)) === storeChain ? 0 : 1;
          if (aMatch !== bMatch) return aMatch - bMatch;
        }

        const aScore = scoreMatchAgainstTokens(tokens, `${a.product_name_es || a.product_name || ''} ${cleanBrand(a.brands)}`);
        const bScore = scoreMatchAgainstTokens(tokens, `${b.product_name_es || b.product_name || ''} ${cleanBrand(b.brands)}`);
        return bScore - aScore;
      });
  } catch {
    return [];
  }
}

async function fetchOffProductByBarcode(
  code: string,
  countriesHint: string[] = []
): Promise<OffDetailedProduct | null> {
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,product_name_es,brands,quantity,stores,nutriments,image_front_small_url,url`;
    const res = await fetchWithTimeout(
      url,
      { headers: { 'User-Agent': 'FitLifePlusMX/2.0 (contacto@fitlifeplus.mx)' } },
      3500
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    if (data?.status !== 1 || !data?.product) return null;
    const p = data.product as Record<string, unknown>;
    const name = String(p.product_name_es || p.product_name || '').trim();
    if (!name) return null;

    const { nutrition, hasNutrition } = extractNutritionFromOff(p.nutriments);
    return {
      code: String(p.code || code),
      name,
      brand: cleanBrand(p.brands),
      quantity: String(p.quantity || '').trim(),
      stores: String(p.stores || '').trim(),
      imageUrl: p.image_front_small_url ? String(p.image_front_small_url) : null,
      productUrl: p.url ? String(p.url) : `https://mx.openfoodfacts.org/producto/${code}`,
      countries: countriesHint,
      nutrition,
      hasNutrition,
    };
  } catch {
    return null;
  }
}

function resolveNutritionForStoreItem(
  item: StoreCandidate,
  offByBarcode: Map<string, OffDetailedProduct>,
  offProducts: OffDetailedProduct[]
): { nutrition: NutritionProfile100; source: LiveMxProductResult['nutritionSource'] } {
  for (const code of item.barcodes) {
    const exact = offByBarcode.get(code);
    if (exact && exact.hasNutrition) {
      return { nutrition: exact.nutrition, source: 'openfoodfacts_mx' };
    }
  }

  const tokens = tokenizeSearchText(`${item.name} ${item.brand}`);
  let bestOff: OffDetailedProduct | null = null;
  let bestScore = 0;
  for (const off of offProducts) {
    if (!off.hasNutrition) continue;
    const s = scoreMatchAgainstTokens(tokens, `${off.name} ${off.brand}`);
    if (s > bestScore) {
      bestScore = s;
      bestOff = off;
    }
  }
  if (bestOff && bestScore >= 0.55) {
    return { nutrition: bestOff.nutrition, source: 'openfoodfacts_mx' };
  }

  const staple = matchVerifiedMxStaple(`${item.name} ${item.brand}`);
  if (staple) {
    return {
      nutrition: {
        calories100g: staple.calories100g,
        protein100g: staple.protein100g,
        carbs100g: staple.carbs100g,
        sugars100g: staple.sugars100g,
        fat100g: staple.fat100g,
        satFat100g: staple.satFat100g,
        fiber100g: staple.fiber100g,
        sodiumMg100g: staple.sodiumMg100g,
      },
      source: 'verified_foods',
    };
  }

  return {
    nutrition: {
      calories100g: 0,
      protein100g: 0,
      carbs100g: 0,
      sugars100g: 0,
      fat100g: 0,
      satFat100g: 0,
      fiber100g: 0,
      sodiumMg100g: 0,
    },
    source: 'unverified',
  };
}

function mapStoreCandidateToResult(
  item: StoreCandidate,
  offByBarcode: Map<string, OffDetailedProduct>,
  offProducts: OffDetailedProduct[],
  nowIso: string
): LiveMxProductResult {
  const storeMeta = STORE_MAP[item.storeChain];
  const parsedQty = parseQuantityGrams(undefined, item.name);
  const { nutrition, source } = resolveNutritionForStoreItem(item, offByBarcode, offProducts);

  return {
    id: item.id,
    name: item.name,
    brand: item.brand,
    storeChain: item.storeChain,
    storeName: storeMeta.name,
    storeFormat: storeMeta.format,
    category: 'Tienda MX en Vivo',
    packageLabel: parsedQty.label,
    packageWeightG: parsedQty.weightG,
    isLiquid: parsedQty.isLiquid,
    priceMxn: item.priceMxn,
    priceSource: 'live_api',
    productUrl: item.productUrl,
    imageUrl: item.imageUrl,
    fetchedAt: nowIso,
    nutritionSource: source,
    ...nutrition,
  };
}

function mapOffToResult(
  off: OffDetailedProduct,
  selectedStore: 'all' | StoreChainId,
  nowIso: string
): LiveMxProductResult {
  const parsedQty = parseQuantityGrams(off.quantity, off.name);
  const detected = detectStoreFromText(off.stores, off.brand);
  const storeChain: StoreChainId =
    selectedStore !== 'all' ? selectedStore : detected ?? 'walmart';
  const storeMeta = STORE_MAP[storeChain];
  const storeName =
    selectedStore !== 'all'
      ? storeMeta.name
      : detected
        ? storeMeta.name
        : 'Autoservicios MX';

  return {
    id: `off-${off.code}`,
    name: off.name,
    brand: off.brand,
    storeChain,
    storeName,
    storeFormat: storeMeta.format,
    category: 'Open Food Facts MX',
    packageLabel: parsedQty.label,
    packageWeightG: parsedQty.weightG,
    isLiquid: parsedQty.isLiquid,
    priceMxn: null,
    priceSource: 'openfoodfacts_only',
    productUrl: off.productUrl,
    imageUrl: off.imageUrl,
    fetchedAt: nowIso,
    nutritionSource: 'openfoodfacts_mx',
    ...off.nutrition,
  };
}

function sanitizeSecret(raw: string | undefined, keyName: string): string {
  let val = (raw || '').trim();
  const prefixRe = new RegExp(`^${keyName}\\s*=\\s*`, 'i');
  val = val.replace(prefixRe, '').trim();
  return val.replace(/^["'`]+|["'`]+$/g, '').trim();
}

async function trySerperOrSerpApi(
  query: string,
  storeChain: 'all' | StoreChainId,
  city: string,
  offProducts: OffDetailedProduct[],
  nowIso: string
): Promise<{ provider: 'serper' | 'serpapi'; results: LiveMxProductResult[] } | null> {
  const serperKey = sanitizeSecret(process.env.SERPER_API_KEY, 'SERPER_API_KEY');
  const serpApiKey = sanitizeSecret(process.env.SERPAPI_API_KEY, 'SERPAPI_API_KEY');
  if (!serperKey && !serpApiKey) return null;

  const storeLabel = storeChain !== 'all' ? STORE_MAP[storeChain].name : undefined;
  const shoppingQuery = storeLabel ? `${query} ${storeLabel} Mexico` : `${query} supermercado Mexico`;
  let provider: 'serper' | 'serpapi' = 'serper';
  let items: Record<string, unknown>[] = [];

  try {
    if (serperKey) {
      const res = await fetchWithTimeout(
        'https://google.serper.dev/shopping',
        {
          method: 'POST',
          headers: { 'X-API-KEY': serperKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ q: shoppingQuery, gl: 'mx', hl: 'es', num: 20 }),
        },
        5500
      );
      if (res.ok) {
        const data = (await res.json()) as Record<string, unknown>;
        items = Array.isArray(data?.shopping) ? (data.shopping as Record<string, unknown>[]) : [];
      }
    } else if (serpApiKey) {
      provider = 'serpapi';
      const u = new URL('https://serpapi.com/search.json');
      u.searchParams.set('engine', 'google_shopping');
      u.searchParams.set('q', shoppingQuery);
      u.searchParams.set('gl', 'mx');
      u.searchParams.set('hl', 'es');
      u.searchParams.set('location', `${city}, Mexico`);
      u.searchParams.set('api_key', serpApiKey);
      const res = await fetchWithTimeout(u.toString(), {}, 6000);
      if (res.ok) {
        const data = (await res.json()) as Record<string, unknown>;
        items = Array.isArray(data?.shopping_results)
          ? (data.shopping_results as Record<string, unknown>[])
          : [];
      }
    }
  } catch {
    return null;
  }

  if (items.length === 0) return null;

  const results: LiveMxProductResult[] = [];
  for (let i = 0; i < items.length; i++) {
    const offer = items[i];
    const title = String(offer.title || '').trim();
    const source = String(offer.source || '').trim();
    const link = String(offer.link || offer.product_link || '').trim();
    const price = parseMxnPrice(offer.extracted_price ?? offer.price);
    if (!title || price === null || NON_FOOD_NAME_REGEX.test(title)) continue;

    const detected = detectStoreFromText(source, '', link);
    if (storeChain !== 'all' && detected !== storeChain) continue;

    const targetChain: StoreChainId = detected || (storeChain !== 'all' ? storeChain : 'walmart');
    const storeMeta = STORE_MAP[targetChain];
    const parsedQty = parseQuantityGrams(undefined, title);
    const { nutrition, source: nutritionSource } = resolveNutritionForStoreItem(
      {
        id: `serp-${i}`,
        name: title,
        brand: source,
        storeChain: targetChain === 'costco' ? 'costco' : 'chedraui',
        priceMxn: price,
        productUrl: link || null,
        imageUrl: null,
        barcodes: [],
      },
      new Map(),
      offProducts
    );

    results.push({
      id: `live-${provider}-${i}-${Date.now()}`,
      name: title,
      brand: source || storeMeta.name,
      storeChain: targetChain,
      storeName: storeMeta.name,
      storeFormat: storeMeta.format,
      category: 'Búsqueda MX',
      packageLabel: parsedQty.label,
      packageWeightG: parsedQty.weightG,
      isLiquid: parsedQty.isLiquid,
      priceMxn: price,
      priceSource: 'live_api',
      productUrl: link || null,
      imageUrl: String(offer.imageUrl || offer.thumbnail || '') || null,
      fetchedAt: nowIso,
      nutritionSource,
      ...nutrition,
    });
  }

  return results.length > 0 ? { provider, results } : null;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response('ok', { headers: CORS_HEADERS });
    }

    try {
      let query = '';
      let storeChain: 'all' | StoreChainId = 'all';
      let city = 'México';

      if (request.method === 'GET') {
        const u = new URL(request.url);
        query = String(u.searchParams.get('q') || u.searchParams.get('query') || '').trim();
        storeChain = (u.searchParams.get('storeChain') || 'all') as 'all' | StoreChainId;
        city = String(u.searchParams.get('city') || 'México').trim();
      } else if (request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        query = String(body.query || '').trim();
        storeChain = (String(body.storeChain || 'all').trim() || 'all') as 'all' | StoreChainId;
        city = String(body.city || 'México').trim();
      } else {
        return jsonResponse({ error: 'Método no permitido' }, 405);
      }

      if (query.length < 2) {
        return jsonResponse({ results: [], provider: 'mx_live_stores', cached: false });
      }

      const validStore = storeChain === 'all' || Boolean(STORE_MAP[storeChain]) ? storeChain : 'all';
      const nowIso = new Date().toISOString();

      // 1. Ejecutar búsquedas en paralelo: Chedraui + Costco + Open Food Facts Search-a-licious
      const [chedrauiRaw, costcoRaw, offHits] = await Promise.all([
        fetchChedrauiCandidates(query),
        fetchCostcoCandidates(query),
        searchOpenFoodFactsHits(query, validStore),
      ]);

      // 2. Obtener detalles nutrimentales completos por código de barras (en paralelo, máx 12)
      const barcodesToFetch = new Map<string, string[]>();
      for (const c of chedrauiRaw.slice(0, 6)) {
        if (c.barcodes[0] && !barcodesToFetch.has(c.barcodes[0])) {
          barcodesToFetch.set(c.barcodes[0], ['en:mexico']);
        }
      }
      for (const h of offHits.slice(0, 10)) {
        if (barcodesToFetch.size >= 12) break;
        if (h.code && !barcodesToFetch.has(h.code)) {
          barcodesToFetch.set(h.code, h.countries || []);
        }
      }

      const offFetched = await Promise.all(
        Array.from(barcodesToFetch.entries()).map(([code, countries]) =>
          fetchOffProductByBarcode(code, countries)
        )
      );

      const offByBarcode = new Map<string, OffDetailedProduct>();
      const offProducts: OffDetailedProduct[] = [];
      for (const item of offFetched) {
        if (!item) continue;
        offByBarcode.set(item.code, item);
        if (item.hasNutrition) {
          offProducts.push(item);
        }
      }

      // 3. Si el entorno tiene SERPER_API_KEY o SERPAPI_API_KEY, usarlo primero para todas las cadenas
      const serperRes = await trySerperOrSerpApi(query, validStore, city, offProducts, nowIso);
      if (serperRes) {
        return jsonResponse({
          results: serperRes.results,
          provider: serperRes.provider,
          cached: false,
          notice: `Precios en vivo en México (${city}) + nutrimentos y sellos NOM-051 reales.`,
        });
      }

      // 4. Armar resultados según cadena seleccionada
      const chedrauiMapped = chedrauiRaw.map((c) =>
        mapStoreCandidateToResult(c, offByBarcode, offProducts, nowIso)
      );
      const costcoMapped = costcoRaw.map((c) =>
        mapStoreCandidateToResult(c, offByBarcode, offProducts, nowIso)
      );
      const offMapped = offProducts.map((o) => mapOffToResult(o, validStore, nowIso));

      let results: LiveMxProductResult[] = [];
      let referenceOffers: LiveMxProductResult[] = [];
      let provider: 'mx_live_stores' | 'openfoodfacts_mx' | 'verified_catalog' = 'mx_live_stores';
      let notice = '';

      if (validStore === 'chedraui') {
        results = [...chedrauiMapped, ...offMapped.filter((o) => o.storeChain === 'chedraui' || NATIONAL_MX_BRAND_REGEX.test(o.brand))];
        notice =
          chedrauiMapped.length > 0
            ? 'Precios reales en vivo desde Chedraui México + nutrimentos y sellos NOM-051 reales.'
            : 'Mostrando fichas nutrimentales reales (NOM-051) para Chedraui.';
      } else if (validStore === 'costco') {
        results = [...costcoMapped, ...offMapped.filter((o) => o.storeChain === 'costco' || NATIONAL_MX_BRAND_REGEX.test(o.brand))];
        notice =
          costcoMapped.length > 0
            ? 'Precios reales en vivo desde Costco México + nutrimentos y sellos NOM-051 reales.'
            : 'Mostrando fichas nutrimentales reales (NOM-051) para Costco México.';
      } else if (validStore === 'all') {
        results = [...chedrauiMapped, ...costcoMapped, ...offMapped];
        const hasLivePrices = chedrauiMapped.length > 0 || costcoMapped.length > 0;
        provider = hasLivePrices ? 'mx_live_stores' : 'openfoodfacts_mx';
        notice = hasLivePrices
          ? 'Precios reales en vivo de Chedraui y Costco MX + marcas mexicanas con etiqueta NOM-051 (Open Food Facts MX).'
          : 'Nutrimentos y sellos NOM-051 reales desde Open Food Facts México. Captura el precio de anaquel en cada producto si deseas calcular tu presupuesto.';
      } else {
        // Cadenas sin catálogo público abierto sin clave Serper (Bodega Aurrera, Walmart, Soriana, H-E-B, Sam's Club, City Club)
        const storeMeta = STORE_MAP[validStore];
        const preferredFirst = [...offMapped].sort((a, b) => {
          const aBrand = detectStoreFromText('', a.brand) === validStore ? 0 : NATIONAL_MX_BRAND_REGEX.test(a.brand) ? 1 : 2;
          const bBrand = detectStoreFromText('', b.brand) === validStore ? 0 : NATIONAL_MX_BRAND_REGEX.test(b.brand) ? 1 : 2;
          return aBrand - bBrand;
        });
        results = preferredFirst;
        provider = 'openfoodfacts_mx';
        referenceOffers = [...chedrauiMapped.slice(0, 2), ...costcoMapped.slice(0, 2)];
        notice = `Mostrando marcas reales en México con etiqueta NOM-051 para ${storeMeta.name}. Esta cadena no publica precios abiertos en línea; ingresa el precio de anaquel en la tarjeta o compara precios en vivo en Chedraui / Costco.`;
      }

      // Deduplicar por nombre normalizado + tienda
      const seen = new Set<string>();
      results = results.filter((item) => {
        const key = `${normalizeSearchText(item.name)}|${item.storeChain}|${item.priceMxn ?? 'np'}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      // Respaldo con catálogo verificado FitLife+ si no hubo resultados externos (ej. carnes frescas o falla temporal)
      if (results.length === 0) {
        const staples = searchVerifiedMxStaples(query);
        const fallbackChain: StoreChainId = validStore === 'all' ? 'bodega_aurrera' : validStore;
        const fallbackMeta = STORE_MAP[fallbackChain];
        results = staples.map((s) => ({
          id: `${s.id}-${fallbackChain}`,
          name: s.name,
          brand: s.brand,
          storeChain: fallbackChain,
          storeName: validStore === 'all' ? 'Catálogo Verificado MX' : fallbackMeta.name,
          storeFormat: fallbackMeta.format,
          category: s.category,
          packageLabel: s.packageLabel,
          packageWeightG: s.packageWeightG,
          isLiquid: s.isLiquid,
          priceMxn: null,
          priceSource: 'openfoodfacts_only',
          productUrl: null,
          imageUrl: null,
          fetchedAt: nowIso,
          nutritionSource: 'verified_foods',
          calories100g: s.calories100g,
          protein100g: s.protein100g,
          carbs100g: s.carbs100g,
          sugars100g: s.sugars100g,
          fat100g: s.fat100g,
          satFat100g: s.satFat100g,
          fiber100g: s.fiber100g,
          sodiumMg100g: s.sodiumMg100g,
        }));
        if (results.length > 0) {
          provider = 'verified_catalog';
          notice =
            validStore === 'all'
              ? 'Mostrando fichas verificadas FitLife+ con sellos NOM-051 reales. Ingresa el precio que ves en tienda para calcular tu presupuesto.'
              : `Mostrando fichas verificadas FitLife+ con sellos NOM-051 para ${fallbackMeta.name}. Ingresa el precio de anaquel en la tarjeta.`;
        }
      }

      return jsonResponse({
        results: results.slice(0, 20),
        referenceOffers,
        provider,
        cached: false,
        notice,
      });
    } catch (err) {
      return jsonResponse(
        {
          results: [],
          error: err instanceof Error ? err.message : 'Error consultando productos en México',
        },
        500
      );
    }
  },
};
