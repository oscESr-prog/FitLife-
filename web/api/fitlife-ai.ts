const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const UNHEALTHY_REJECTION = 'Ups... No puedo generar una combinación sana';

function sanitizeSecret(raw: string | undefined, keyName: string): string {
  let val = (raw || '').trim();
  const prefixRe = new RegExp(`^${keyName}\\s*=\\s*`, 'i');
  val = val.replace(prefixRe, '').trim();
  val = val.replace(/^["'`]+|["'`]+$/g, '').trim();
  return val;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function callGeminiJson(parts: unknown[], responseSchema: unknown, temperature = 0.4) {
  const apiKey = sanitizeSecret(process.env.GEMINI_API_KEY, 'GEMINI_API_KEY');
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no configurada en Vercel ni Supabase Edge Function fitlife-ai.');
  }
  if (!apiKey.startsWith('AIza')) {
    throw new Error(
      'El valor de GEMINI_API_KEY en Vercel no tiene formato de llave de Google AI Studio (debe empezar con "AIza...", sin comillas ni prefijo GEMINI_API_KEY=).'
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const generationConfig: Record<string, unknown> = {
    temperature,
    responseMimeType: 'application/json',
    responseSchema,
    maxOutputTokens: 4096,
  };
  if (GEMINI_MODEL.startsWith('gemini-2.5')) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    if (errText.includes('API key not valid') || errText.includes('API_KEY_INVALID')) {
      throw new Error(
        'La GEMINI_API_KEY configurada fue rechazada por Google (API key not valid). Genera o copia una llave nueva en https://aistudio.google.com/apikey (empieza con "AIza..."), asegúrate de no restringirla por HTTP referrer/sitio web y pégala sin comillas en Vercel -> Settings -> Environment Variables.'
      );
    }
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error('Gemini no devolvió contenido estructurado.');
  return JSON.parse(raw);
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response('ok', { headers: CORS_HEADERS });
    }
    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Método no permitido' }, 405);
    }

    if (!sanitizeSecret(process.env.GEMINI_API_KEY, 'GEMINI_API_KEY')) {
      return jsonResponse(
        { error: 'FITLIFE_AI_NOT_CONFIGURED', message: 'GEMINI_API_KEY no está configurada en Vercel.' },
        503
      );
    }

    try {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const action = body?.action;

      if (action === 'scan_pantry') {
        const imageBase64 = String(body.imageBase64 || '');
        const mimeType = String(body.mimeType || 'image/jpeg');
        const scanMode = String(body.scanMode || 'auto');

        if (!imageBase64 || imageBase64.length < 50) {
          return jsonResponse({ error: 'Imagen no válida para escanear.' }, 400);
        }

        const prompt = `Analiza esta imagen (modo: ${scanMode}). Puede ser una foto de refrigerador/alacena o un ticket de supermercado en México (Walmart, Bodega Aurrera, Chedraui, Soriana, H-E-B, Costco, Sam's Club, City Club).
Extrae todos los ALIMENTOS comestibles visibles o listados en el ticket. Ignora productos de limpieza, bolsas o artículos no comestibles.
Para cada alimento estima su nombre claro en español, marca si se ve, categoría (Proteínas, Carbohidratos, Verduras, Frutas, Lácteos, Grasas Saludables, General), peso aproximado en gramos (quantity_g), etiqueta de unidad (unit_label), precio en MXN si aparece en ticket (estimated_price_mxn o 0) y tabla nutrimental estimada por 100g.`;

        const schema = {
          type: 'OBJECT',
          properties: {
            detectedSource: { type: 'STRING', enum: ['fridge_photo', 'supermarket_receipt', 'pantry_photo'] },
            storeName: { type: 'STRING' },
            items: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  name: { type: 'STRING' },
                  brand: { type: 'STRING' },
                  category: { type: 'STRING' },
                  quantity_g: { type: 'NUMBER' },
                  unit_label: { type: 'STRING' },
                  estimated_price_mxn: { type: 'NUMBER' },
                  calories_100g: { type: 'NUMBER' },
                  protein_100g: { type: 'NUMBER' },
                  carbs_100g: { type: 'NUMBER' },
                  fat_100g: { type: 'NUMBER' },
                },
                required: ['name', 'category', 'quantity_g', 'unit_label', 'calories_100g', 'protein_100g', 'carbs_100g', 'fat_100g'],
              },
            },
          },
          required: ['detectedSource', 'items'],
        };

        const parsed = await callGeminiJson(
          [{ text: prompt }, { inlineData: { mimeType, data: imageBase64 } }],
          schema,
          0.2
        );
        return jsonResponse(parsed);
      }

      if (action === 'recipe') {
        const ingredients = Array.isArray(body.ingredients) ? body.ingredients.map(String) : [];
        const profile = (body.profile as Record<string, unknown>) || {};
        const remaining = (body.remainingMacros as Record<string, unknown>) || null;
        const mealPreference = String(body.mealPreference || 'cualquier comida');

        const prompt = `Eres el Chef Nutricional IA de FitLife+ en México.
Ingredientes REALES disponibles en la despensa del usuario: ${ingredients.join(', ')}.
Perfil del usuario: objetivo=${String(profile.fitness_goal || 'maintain')}, meta diaria=${String(profile.calorie_goal || 2000)} kcal, ${String(profile.protein_goal || 150)}g proteína.
${remaining ? `Macros restantes HOY: ${String(remaining.calories)} kcal, ${String(remaining.protein)}g proteína.` : ''}
Preferencia: ${mealPreference}.`;

        const schema = {
          type: 'OBJECT',
          properties: {
            canCreateHealthyRecipe: { type: 'BOOLEAN' },
            reason: { type: 'STRING' },
            suggestedHealthyAdditions: { type: 'ARRAY', items: { type: 'STRING' } },
            title: { type: 'STRING' },
            description: { type: 'STRING' },
            prepTimeMin: { type: 'INTEGER' },
            difficulty: { type: 'STRING', enum: ['Fácil', 'Media'] },
            servings: { type: 'INTEGER' },
            ingredients: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  name: { type: 'STRING' },
                  grams: { type: 'NUMBER' },
                  measure: { type: 'STRING' },
                },
                required: ['name', 'grams', 'measure'],
              },
            },
            steps: { type: 'ARRAY', items: { type: 'STRING' } },
            macrosPerServing: {
              type: 'OBJECT',
              properties: {
                calories: { type: 'NUMBER' },
                protein: { type: 'NUMBER' },
                carbs: { type: 'NUMBER' },
                sugars: { type: 'NUMBER' },
                fat: { type: 'NUMBER' },
                satFat: { type: 'NUMBER' },
                fiber: { type: 'NUMBER' },
                sodiumMg: { type: 'NUMBER' },
              },
              required: ['calories', 'protein', 'carbs', 'sugars', 'fat', 'satFat', 'fiber', 'sodiumMg'],
            },
            goalAlignment: { type: 'STRING' },
          },
          required: ['canCreateHealthyRecipe'],
        };

        const parsed = await callGeminiJson([{ text: prompt }], schema, 0.45);
        if (!parsed.canCreateHealthyRecipe) {
          return jsonResponse({
            canCreateHealthyRecipe: false,
            message: UNHEALTHY_REJECTION,
            reason: parsed.reason || 'Los ingredientes actuales no permiten una combinación saludable.',
            suggestedHealthyAdditions: parsed.suggestedHealthyAdditions || [],
          });
        }
        return jsonResponse({
          canCreateHealthyRecipe: true,
          recipe: { ...parsed, source: 'gemini_edge' },
        });
      }

      return jsonResponse({ error: `Acción no soportada: ${String(action)}` }, 400);
    } catch (err) {
      return jsonResponse(
        { error: err instanceof Error ? err.message : 'Error interno en fitlife-ai' },
        500
      );
    }
  },
};
