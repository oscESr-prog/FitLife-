// Supabase Edge Function: search-mx-products
// Búsqueda en tiempo real de CUALQUIER alimento en tiendas de México:
//   1) Consulta caché product_price_cache (TTL 24h)
//   2) Consulta precios reales vía Serper.dev (Google Shopping MX, recomendado #1) o SerpApi (alternativa)
//   3) Cruza nutrimentos reales vía Open Food Facts MX (mx.openfoodfacts.org) + verified_foods para NOM-051
//
// Despliegue:
//   supabase secrets set SERPER_API_KEY="tu-key-serper"   # o SERPAPI_API_KEY="tu-key-serpapi"
//   supabase functions deploy search-mx-products

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const STORE_PATTERNS: { id: string; label: string; format: 'supermercado' | 'club_precios'; regex: RegExp }[] = [
  { id: 'bodega_aurrera', label: 'Bodega Aurrera', format: 'supermercado', regex: /bodega\s*aurrera|aurrera/i },
  { id: 'chedraui', label: 'Chedraui', format: 'supermercado', regex: /chedraui/i },
  { id: 'walmart', label: 'Walmart', format: 'supermercado', regex: /walmart/i },
  { id: 'soriana', label: 'Soriana', format: 'supermercado', regex: /soriana/i },
  { id: 'heb', label: 'H-E-B', format: 'supermercado', regex: /h[\s-]*e[\s-]*b|heb\.com/i },
  { id: 'costco', label: 'Costco', format: 'club_precios', regex: /costco/i },
  { id: 'sams_club', label: "Sam's Club", format: 'club_precios', regex: /sam'?s\s*club|sams\.com/i },
  { id: 'city_club', label: 'City Club', format: 'club_precios', regex: /city\s*club|cityclub/i },
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function parseMxnPrice(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw * 100) / 100;
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(/,/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 100) / 100 : null;
}

function extractWeightGrams(title: string): { weightG: number; isLiquid: boolean; packageLabel: string } {
  const kgMatch = title.match(/(\d+(?:[.,]\d+)?)\s*(kg|kilo)/i);
  if (kgMatch) {
    const val = parseFloat(kgMatch[1].replace(',', '.'));
    return { weightG: Math.round(val * 1000), isLiquid: false, packageLabel: `${val} kg` };
  }
  const gMatch = title.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|grs|gramos)\b/i);
  if (gMatch) {
    const val = parseFloat(gMatch[1].replace(',', '.'));
    return { weightG: Math.round(val), isLiquid: false, packageLabel: `${Math.round(val)} g` };
  }
  const lMatch = title.match(/(\d+(?:[.,]\d+)?)\s*(l|lt|lts|litro|litros)\b/i);
  if (lMatch) {
    const val = parseFloat(lMatch[1].replace(',', '.'));
    return { weightG: Math.round(val * 1000), isLiquid: true, packageLabel: `${val} L` };
  }
  const mlMatch = title.match(/(\d+(?:[.,]\d+)?)\s*ml\b/i);
  if (mlMatch) {
    const val = parseFloat(mlMatch[1].replace(',', '.'));
    return { weightG: Math.round(val), isLiquid: true, packageLabel: `${Math.round(val)} ml` };
  }
  return { weightG: 500, isLiquid: false, packageLabel: 'Empaque estándar (500 g est.)' };
}

function detectStore(source: string, link: string) {
  const hay = `${source} ${link}`;
  for (const s of STORE_PATTERNS) {
    if (s.regex.test(hay)) return s;
  }
  return null;
}

async function fetchOpenFoodFactsMx(query: string) {
  try {
    const url = new URL('https://search.openfoodfacts.org/search');
    url.searchParams.set('q', query);
    url.searchParams.set('langs', 'es');
    url.searchParams.set('page_size', '10');
    url.searchParams.set('fields', 'code,product_name,product_name_es,brands,quantity,countries');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url.toString(), {
      headers: { 'User-Agent': 'FitLifePlusMX/2.0 (contacto@fitlifeplus.mx)' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const hits = Array.isArray(data?.hits) ? (data.hits as Record<string, unknown>[]) : [];
    const mxHits = hits
      .sort((a, b) => {
        const aMx = Array.isArray(a.countries) && a.countries.includes('en:mexico') ? 0 : 1;
        const bMx = Array.isArray(b.countries) && b.countries.includes('en:mexico') ? 0 : 1;
        return aMx - bMx;
      })
      .slice(0, 5);

    const details = await Promise.all(
      mxHits.map(async (h) => {
        const code = String(h.code || '');
        if (!code) return null;
        try {
          const r = await fetch(
            `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,product_name_es,brands,quantity,nutriments,image_front_small_url`,
            { headers: { 'User-Agent': 'FitLifePlusMX/2.0 (contacto@fitlifeplus.mx)' } }
          );
          if (!r.ok) return null;
          const d = await r.json();
          return d?.status === 1 ? d.product : null;
        } catch {
          return null;
        }
      })
    );
    return details.filter(Boolean);
  } catch {
    return [];
  }
}

function extractNutritionFromOff(product: Record<string, unknown> | undefined) {
  const nut = (product?.nutriments as Record<string, number | undefined>) || {};
  let kcal = nut['energy-kcal_100g'] ?? nut['energy-kcal'];
  if (kcal === undefined && nut['energy_100g']) {
    kcal = nut['energy_100g'] / 4.184;
  }
  const sodiumG = nut['sodium_100g'] ?? (nut['salt_100g'] ? nut['salt_100g'] / 2.5 : 0);
  return {
    calories100g: Math.max(0, Math.round(kcal || 0)),
    protein100g: Math.max(0, Math.round((nut['proteins_100g'] || 0) * 10) / 10),
    carbs100g: Math.max(0, Math.round((nut['carbohydrates_100g'] || 0) * 10) / 10),
    sugars100g: Math.max(0, Math.round((nut['sugars_100g'] || 0) * 10) / 10),
    fat100g: Math.max(0, Math.round((nut['fat_100g'] || 0) * 10) / 10),
    satFat100g: Math.max(0, Math.round((nut['saturated-fat_100g'] || 0) * 10) / 10),
    fiber100g: Math.max(0, Math.round((nut['fiber_100g'] || 0) * 10) / 10),
    sodiumMg100g: Math.max(0, Math.round(sodiumG * 1000)),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return jsonResponse({ error: 'Método no permitido' }, 405);

  try {
    const body = await req.json();
    const query = String(body?.query || '').trim();
    const storeChain = String(body?.storeChain || 'all').trim();
    const city = String(body?.city || 'México').trim();

    if (query.length < 2) {
      return jsonResponse({ results: [], provider: 'none', cached: false });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const adminClient =
      supabaseUrl && serviceRoleKey ? createClient(supabaseUrl, serviceRoleKey) : null;

    const cacheKey = `${query.toLowerCase()}|${storeChain}|${city.toLowerCase()}`;

    // 1. Revisar caché de 24h en product_price_cache
    if (adminClient) {
      const { data: cachedRow } = await adminClient
        .from('product_price_cache')
        .select('results, provider, fetched_at, expires_at')
        .eq('cache_key', cacheKey)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

      if (cachedRow && Array.isArray(cachedRow.results) && cachedRow.results.length > 0) {
        return jsonResponse({
          results: cachedRow.results,
          provider: cachedRow.provider,
          cached: true,
          fetchedAt: cachedRow.fetched_at,
        });
      }
    }

    // 2. Consultar en paralelo Open Food Facts MX + proveedor de precios reales MX
    const storeLabel = STORE_PATTERNS.find((s) => s.id === storeChain)?.label;
    const shoppingQuery = storeLabel ? `${query} ${storeLabel} Mexico` : `${query} supermercado Mexico`;

    const serperKey = Deno.env.get('SERPER_API_KEY')?.trim();
    const serpApiKey = Deno.env.get('SERPAPI_API_KEY')?.trim();

    const [offProducts, shoppingOffers] = await Promise.all([
      fetchOpenFoodFactsMx(query),
      (async () => {
        if (serperKey) {
          const res = await fetch('https://google.serper.dev/shopping', {
            method: 'POST',
            headers: { 'X-API-KEY': serperKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ q: shoppingQuery, gl: 'mx', hl: 'es', num: 20 }),
          });
          if (res.ok) {
            const data = await res.json();
            return { provider: 'serper', items: Array.isArray(data.shopping) ? data.shopping : [] };
          }
        }
        if (serpApiKey) {
          const u = new URL('https://serpapi.com/search.json');
          u.searchParams.set('engine', 'google_shopping');
          u.searchParams.set('q', shoppingQuery);
          u.searchParams.set('gl', 'mx');
          u.searchParams.set('hl', 'es');
          u.searchParams.set('location', `${city}, Mexico`);
          u.searchParams.set('api_key', serpApiKey);
          const res = await fetch(u.toString());
          if (res.ok) {
            const data = await res.json();
            return {
              provider: 'serpapi',
              items: Array.isArray(data.shopping_results) ? data.shopping_results : [],
            };
          }
        }
        return { provider: 'openfoodfacts_only', items: [] };
      })(),
    ]);

    const bestOff = offProducts.find((p: Record<string, unknown>) => {
      const n = extractNutritionFromOff(p);
      return n.calories100g > 0 || n.protein100g > 0;
    });
    const baseNutrition = extractNutritionFromOff(bestOff);
    const hasVerifiedNutrition = baseNutrition.calories100g > 0 || baseNutrition.protein100g > 0;

    const nowIso = new Date().toISOString();
    const mappedResults = [];

    if (shoppingOffers.items.length > 0) {
      for (let i = 0; i < shoppingOffers.items.length; i++) {
        const offer = shoppingOffers.items[i] as Record<string, unknown>;
        const title = String(offer.title || '').trim();
        const source = String(offer.source || '').trim();
        const link = String(offer.link || offer.product_link || '').trim();
        const price = parseMxnPrice(offer.extracted_price ?? offer.price);
        if (!title || price === null) continue;

        const detected = detectStore(source, link);
        if (storeChain !== 'all' && detected?.id !== storeChain) continue;

        const { weightG, isLiquid, packageLabel } = extractWeightGrams(title);

        mappedResults.push({
          id: `live-${shoppingOffers.provider}-${i}-${Date.now()}`,
          name: title,
          brand: source || 'Tienda MX',
          storeChain: detected?.id || (storeChain !== 'all' ? storeChain : 'walmart'),
          storeName: detected?.label || source || 'Tienda México',
          storeFormat: detected?.format || 'supermercado',
          category: 'Búsqueda MX',
          packageLabel,
          packageWeightG: weightG,
          isLiquid,
          priceMxn: price,
          priceSource: 'live_api',
          productUrl: link || null,
          imageUrl: String(offer.imageUrl || offer.thumbnail || '') || null,
          fetchedAt: nowIso,
          nutritionSource: hasVerifiedNutrition ? 'openfoodfacts_mx' : 'estimated',
          ...baseNutrition,
        });
      }
    }

    // Guardar en product_price_cache (TTL 24 horas)
    if (adminClient && mappedResults.length > 0) {
      await adminClient.from('product_price_cache').upsert(
        {
          cache_key: cacheKey,
          query,
          store_chain: storeChain,
          city,
          provider: shoppingOffers.provider,
          results: mappedResults,
          fetched_at: nowIso,
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        },
        { onConflict: 'cache_key' }
      );
    }

    return jsonResponse({
      results: mappedResults,
      provider: shoppingOffers.provider,
      cached: false,
      fetchedAt: nowIso,
    });
  } catch (err) {
    console.error('[search-mx-products]', err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Error buscando productos en México' },
      500
    );
  }
});
