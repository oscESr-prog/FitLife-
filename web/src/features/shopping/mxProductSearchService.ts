import type { StoreChainId, StoreFormat } from '../../api/database.types';
import { isSupabaseConfigured, supabase } from '../../api/supabaseClient';
import { idbGet, idbSet } from '../../offline/indexedDb';
import { createMutationId } from '../../offline/syncQueue';
import { useSyncStore } from '../../stores/useSyncStore';
import type { ShoppingDraftItem } from '../../stores/useShoppingDraftStore';
import {
  detectStoreFromText,
  MEXICO_CITIES,
  MEXICO_STORES,
  parseQuantityGrams,
  scoreMatchAgainstTokens,
  searchVerifiedMxStaples,
  STORE_MAP,
  tokenizeSearchText,
  type StoreChainMeta,
} from './mxNutritionCatalog';

export { MEXICO_CITIES, MEXICO_STORES, STORE_MAP, type StoreChainMeta };

export interface LiveMxProduct {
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
  /** Precio real en MXN desde tienda en línea / Serper, o null si requiere captura manual en tienda */
  priceMxn: number | null;
  priceSource: 'live_api' | 'openfoodfacts_only' | 'user_manual';
  productUrl: string | null;
  imageUrl: string | null;
  fetchedAt: string;
  nutritionSource: 'openfoodfacts_mx' | 'verified_foods' | 'estimated' | 'unverified';
  calories100g: number;
  protein100g: number;
  carbs100g: number;
  sugars100g: number;
  fat100g: number;
  satFat100g: number;
  fiber100g: number;
  sodiumMg100g: number;
}

export interface MxSearchResponse {
  results: LiveMxProduct[];
  referenceOffers?: LiveMxProduct[];
  provider:
    | 'serper'
    | 'serpapi'
    | 'mx_live_stores'
    | 'openfoodfacts_mx'
    | 'verified_catalog'
    | 'offline_cache';
  cached: boolean;
  notice?: string;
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

function buildVerifiedCatalogResults(
  query: string,
  selectedStore: 'all' | StoreChainId
): LiveMxProduct[] {
  const staples = searchVerifiedMxStaples(query);
  const nowIso = new Date().toISOString();
  const chain: StoreChainId = selectedStore === 'all' ? 'bodega_aurrera' : selectedStore;
  const meta = STORE_MAP[chain];

  return staples.map((s) => ({
    id: `${s.id}-${chain}`,
    name: s.name,
    brand: s.brand,
    storeChain: chain,
    storeName: selectedStore === 'all' ? 'Catálogo Verificado MX' : meta.name,
    storeFormat: meta.format,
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
}

interface OffHit {
  code: string;
  product_name?: string;
  product_name_es?: string;
  brands?: string[] | string;
  countries?: string[];
}

/**
 * Respaldo directo en navegador vía Search-a-licious (search.openfoodfacts.org) + Product v2 API,
 * evitando cgi/search.pl que frecuentemente devuelve HTTP 503.
 */
async function searchOpenFoodFactsMxLive(
  query: string,
  selectedStore: 'all' | StoreChainId
): Promise<LiveMxProduct[]> {
  const url = new URL('https://search.openfoodfacts.org/search');
  url.searchParams.set('q', query);
  url.searchParams.set('langs', 'es');
  url.searchParams.set('page_size', '14');
  url.searchParams.set('fields', 'code,product_name,product_name_es,brands,countries');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const hits = Array.isArray(data?.hits) ? (data.hits as OffHit[]) : [];
    if (hits.length === 0) return [];

    const tokens = tokenizeSearchText(query);
    const prioritized = [...hits]
      .filter((h) => h.code && (h.product_name_es || h.product_name))
      .sort((a, b) => {
        const aMx = (a.countries || []).includes('en:mexico') ? 0 : 1;
        const bMx = (b.countries || []).includes('en:mexico') ? 0 : 1;
        if (aMx !== bMx) return aMx - bMx;
        const a750 = String(a.code).startsWith('750') ? 0 : 1;
        const b750 = String(b.code).startsWith('750') ? 0 : 1;
        if (a750 !== b750) return a750 - b750;
        const aScore = scoreMatchAgainstTokens(tokens, `${a.product_name_es || a.product_name || ''} ${cleanBrand(a.brands)}`);
        const bScore = scoreMatchAgainstTokens(tokens, `${b.product_name_es || b.product_name || ''} ${cleanBrand(b.brands)}`);
        return bScore - aScore;
      })
      .slice(0, 8);

    const detailResponses = await Promise.all(
      prioritized.map(async (h) => {
        const detailCtrl = new AbortController();
        const detailTimer = setTimeout(() => detailCtrl.abort(), 4000);
        try {
          const r = await fetch(
            `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(h.code)}.json?fields=code,product_name,product_name_es,brands,quantity,stores,nutriments,image_front_small_url,url`,
            { signal: detailCtrl.signal }
          );
          clearTimeout(detailTimer);
          if (!r.ok) return null;
          const d = await r.json();
          return d?.status === 1 ? (d.product as Record<string, unknown>) : null;
        } catch {
          clearTimeout(detailTimer);
          return null;
        }
      })
    );

    const nowIso = new Date().toISOString();
    const mapped: LiveMxProduct[] = [];

    for (const p of detailResponses) {
      if (!p) continue;
      const name = String(p.product_name_es || p.product_name || '').trim();
      if (!name) continue;
      const nut = (p.nutriments as Record<string, number | undefined>) || {};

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

      if (calories100g === 0 && protein100g === 0 && carbs100g === 0 && fat100g === 0) continue;

      const parsedQty = parseQuantityGrams(String(p.quantity || ''), name);
      const brandStr = cleanBrand(p.brands);
      const detected = detectStoreFromText(String(p.stores || ''), brandStr);
      const targetChain: StoreChainId =
        selectedStore !== 'all' ? selectedStore : detected ?? 'walmart';
      const storeMeta = STORE_MAP[targetChain];

      mapped.push({
        id: `off-${String(p.code || Math.random().toString(36).slice(2, 8))}`,
        name,
        brand: brandStr,
        storeChain: targetChain,
        storeName:
          selectedStore !== 'all'
            ? storeMeta.name
            : detected
              ? storeMeta.name
              : 'Autoservicios MX',
        storeFormat: storeMeta.format,
        category: 'Open Food Facts MX',
        packageLabel: parsedQty.label,
        packageWeightG: parsedQty.weightG,
        isLiquid: parsedQty.isLiquid,
        priceMxn: null,
        priceSource: 'openfoodfacts_only',
        productUrl: p.url ? String(p.url) : `https://mx.openfoodfacts.org/producto/${String(p.code || '')}`,
        imageUrl: p.image_front_small_url ? String(p.image_front_small_url) : null,
        fetchedAt: nowIso,
        nutritionSource: 'openfoodfacts_mx',
        calories100g,
        protein100g,
        carbs100g,
        sugars100g,
        fat100g,
        satFat100g,
        fiber100g,
        sodiumMg100g,
      });
    }

    return mapped;
  } catch {
    clearTimeout(timer);
    return [];
  }
}

async function tryVercelMxEndpoint(params: {
  query: string;
  storeChain: 'all' | StoreChainId;
  city: string;
}): Promise<MxSearchResponse | null> {
  if (typeof window === 'undefined') return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9500);
  try {
    const res = await fetch('/api/search-mx-products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }

    const data = (await res.json()) as {
      results?: LiveMxProduct[];
      referenceOffers?: LiveMxProduct[];
      provider?: MxSearchResponse['provider'];
      cached?: boolean;
      notice?: string;
    };

    if (!Array.isArray(data?.results) || data.results.length === 0) {
      return null;
    }

    return {
      results: data.results,
      referenceOffers: Array.isArray(data.referenceOffers) ? data.referenceOffers : undefined,
      provider: data.provider || 'mx_live_stores',
      cached: Boolean(data.cached),
      notice: data.notice,
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export async function searchMexicoProducts(params: {
  query: string;
  storeChain: 'all' | StoreChainId;
  city: string;
}): Promise<MxSearchResponse> {
  const cleanQuery = params.query.trim();
  if (cleanQuery.length < 2) {
    return { results: [], provider: 'openfoodfacts_mx', cached: false };
  }

  const cacheKey = `mx_search_v2_${cleanQuery.toLowerCase()}_${params.storeChain}_${params.city.toLowerCase()}`;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const cached = await idbGet<LiveMxProduct[]>(cacheKey);
    if (cached && cached.length > 0) {
      return {
        results: cached,
        provider: 'offline_cache',
        cached: true,
        notice:
          'Sin conexión: mostrando resultados cacheados anteriormente. Para búsquedas nuevas reconéctate o agrega el producto manualmente.',
      };
    }

    const offlineCatalog = buildVerifiedCatalogResults(cleanQuery, params.storeChain);
    return {
      results: offlineCatalog,
      provider: 'verified_catalog',
      cached: false,
      notice:
        offlineCatalog.length > 0
          ? 'Sin conexión: mostrando fichas verificadas FitLife+ con sellos NOM-051.'
          : 'Sin conexión y sin resultados cacheados para esta búsqueda.',
    };
  }

  // 1. Endpoint serverless de Vercel (/api/search-mx-products): precios reales MX + Open Food Facts MX sin configuración extra
  const vercelRes = await tryVercelMxEndpoint({
    query: cleanQuery,
    storeChain: params.storeChain,
    city: params.city,
  });
  if (vercelRes) {
    await idbSet(cacheKey, vercelRes.results);
    return vercelRes;
  }

  // 2. Supabase Edge Function search-mx-products (por si está desplegada con Serper/SerpApi)
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.functions.invoke('search-mx-products', {
        body: {
          query: cleanQuery,
          storeChain: params.storeChain,
          city: params.city,
        },
      });

      if (!error && data && Array.isArray(data.results) && data.results.length > 0) {
        const liveResults = data.results as LiveMxProduct[];
        await idbSet(cacheKey, liveResults);
        return {
          results: liveResults,
          provider: data.provider === 'serpapi' ? 'serpapi' : 'serper',
          cached: Boolean(data.cached),
        };
      }
    } catch {
      // Continuar al respaldo directo Open Food Facts MX
    }
  }

  // 3. Respaldo directo en navegador: search.openfoodfacts.org + Product v2 API
  const offResults = await searchOpenFoodFactsMxLive(cleanQuery, params.storeChain);
  if (offResults.length > 0) {
    await idbSet(cacheKey, offResults);
    const storeLabel =
      params.storeChain !== 'all' ? STORE_MAP[params.storeChain].name : 'tiendas de México';
    return {
      results: offResults,
      provider: 'openfoodfacts_mx',
      cached: false,
      notice: `Nutrimentos y sellos NOM-051 reales desde Open Food Facts México para ${storeLabel}. Captura el precio de anaquel en cada producto si deseas calcular tu presupuesto.`,
    };
  }

  // 4. Respaldo verificado FitLife+ para alimentos básicos de México
  const catalogResults = buildVerifiedCatalogResults(cleanQuery, params.storeChain);
  if (catalogResults.length > 0) {
    await idbSet(cacheKey, catalogResults);
    return {
      results: catalogResults,
      provider: 'verified_catalog',
      cached: false,
      notice:
        'Mostrando fichas nutricionales verificadas FitLife+ con sellos NOM-051 reales. Ingresa el precio de anaquel en tienda.',
    };
  }

  return {
    results: [],
    provider: 'openfoodfacts_mx',
    cached: false,
  };
}

// ============================================================================
// Guardado y carga de Listas de Compras (Supabase + IndexedDB offline queue)
// ============================================================================
export interface SavedShoppingList {
  id: string;
  name: string;
  storeChain: string;
  totalEstimatedMxn: number;
  createdAt: string;
  items: ShoppingDraftItem[];
}

function listsCacheKey(userId: string) {
  return `cache_shopping_lists_${userId}`;
}

export async function fetchSavedShoppingLists(
  userId: string,
  isDemo: boolean
): Promise<SavedShoppingList[]> {
  const local = (await idbGet<SavedShoppingList[]>(listsCacheKey(userId))) ?? [];
  if (isDemo || !isSupabaseConfigured() || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return local;
  }

  try {
    const { data: lists, error } = await supabase
      .from('shopping_lists')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(12);

    if (error || !lists) return local;
    const listIds = lists.map((l) => l.id);
    if (listIds.length === 0) return [];

    const { data: rows } = await supabase
      .from('shopping_list_items')
      .select('*')
      .in('shopping_list_id', listIds);

    const mapped: SavedShoppingList[] = lists.map((list) => ({
      id: list.id,
      name: list.name,
      storeChain: list.store_chain,
      totalEstimatedMxn: Number(list.total_estimated_mxn),
      createdAt: list.created_at,
      items: (rows || [])
        .filter((r) => r.shopping_list_id === list.id)
        .map((r) => ({
          productId: r.store_product_id || r.id,
          name: r.product_name,
          storeChain: (r.store_chain as StoreChainId) || 'walmart',
          brand: r.brand || 'Genérico',
          category: 'Compras MX',
          packageLabel: r.package_label || `${r.package_weight_g} g`,
          packageWeightG: Number(r.package_weight_g),
          isLiquid: r.is_liquid,
          estimatedPriceMxn: Number(r.estimated_price_mxn),
          calories100g: Number(r.calories_100g),
          protein100g: Number(r.protein_100g),
          carbs100g: Number(r.carbs_100g),
          sugars100g: Number(r.sugars_100g),
          fat100g: Number(r.fat_100g),
          satFat100g: Number(r.sat_fat_100g),
          fiber100g: Number(r.fiber_100g),
          sodiumMg100g: Number(r.sodium_mg_100g),
          units: r.units,
          checked: r.checked,
        })),
    }));

    await idbSet(listsCacheKey(userId), mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function saveShoppingList(
  userId: string,
  name: string,
  items: ShoppingDraftItem[],
  totalMxn: number,
  isDemo: boolean
): Promise<{ list: SavedShoppingList; queuedOffline: boolean }> {
  const uniqueChains = Array.from(new Set(items.map((i) => i.storeChain)));
  const storeChainLabel = uniqueChains.length === 1 ? uniqueChains[0] : 'mixto';
  const mutId = createMutationId('shoplist');

  const newList: SavedShoppingList = {
    id: mutId,
    name,
    storeChain: storeChainLabel,
    totalEstimatedMxn: totalMxn,
    createdAt: new Date().toISOString(),
    items,
  };

  const prev = (await idbGet<SavedShoppingList[]>(listsCacheKey(userId))) ?? [];
  await idbSet(listsCacheKey(userId), [newList, ...prev]);

  if (isDemo || !isSupabaseConfigured()) {
    return { list: newList, queuedOffline: false };
  }

  const enqueue = async () => {
    await useSyncStore.getState().enqueue({
      id: mutId,
      type: 'shopping_list_save',
      userId,
      payload: { name, storeChain: storeChainLabel, totalMxn, items },
    });
    return { list: newList, queuedOffline: true };
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return enqueue();
  }

  try {
    const { data: listRow, error: listErr } = await supabase
      .from('shopping_lists')
      .insert({
        user_id: userId,
        name,
        store_chain: storeChainLabel,
        total_estimated_mxn: totalMxn,
        client_mutation_id: mutId,
      })
      .select('id, created_at')
      .single();

    if (listErr || !listRow) throw listErr || new Error('Error guardando lista');

    if (items.length > 0) {
      const { error: itemsErr } = await supabase.from('shopping_list_items').insert(
        items.map((it) => ({
          shopping_list_id: listRow.id,
          store_product_id: it.productId,
          product_name: it.name,
          store_chain: it.storeChain,
          brand: it.brand,
          package_label: it.packageLabel,
          package_weight_g: it.packageWeightG,
          units: it.units,
          estimated_price_mxn: it.estimatedPriceMxn,
          calories_100g: it.calories100g,
          protein_100g: it.protein100g,
          carbs_100g: it.carbs100g,
          sugars_100g: it.sugars100g,
          fat_100g: it.fat100g,
          sat_fat_100g: it.satFat100g,
          fiber_100g: it.fiber100g,
          sodium_mg_100g: it.sodiumMg100g,
          is_liquid: it.isLiquid,
          checked: it.checked,
        }))
      );
      if (itemsErr) throw itemsErr;
    }

    return {
      list: { ...newList, id: listRow.id, createdAt: listRow.created_at },
      queuedOffline: false,
    };
  } catch {
    return enqueue();
  }
}
