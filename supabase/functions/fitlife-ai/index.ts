// Supabase Edge Function: fitlife-ai
// Aloja de forma segura GEMINI_API_KEY en el servidor (nunca en el navegador).
// Sin dependencias externas para despliegue inmediato desde CLI o Supabase Dashboard -> Via Editor.
// Acciones soportadas:
//   - "recipe": Chef IA conectado a la despensa real + macros restantes del día
//   - "scan_pantry": Escáner IA multimodal (foto de refrigerador, alacena o ticket del súper)
//   - "coach_insights": Coach Nutricional IA sobre historial real, Score y predicciones
//   - "optimize_cart": Optimizador IA de carrito de compras MX (NOM-051 + costo/proteína)

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const GEMINI_MODEL = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';
const UNHEALTHY_REJECTION = 'Ups... No puedo generar una combinación sana';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

async function verifySupabaseUser(authHeader: string): Promise<{ id: string } | null> {
  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim();
  const supabaseAnonKey = (Deno.env.get('SUPABASE_ANON_KEY') || '').trim();
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!supabaseUrl || !supabaseAnonKey || !token) return null;

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey,
      },
    });
    if (!res.ok) return null;
    const user = (await res.json()) as { id?: string };
    return user?.id ? { id: user.id } : null;
  } catch {
    return null;
  }
}

function sanitizeSecret(raw: string | undefined, keyName: string): string {
  let val = (raw || '').trim();
  const prefixRe = new RegExp(`^${keyName}\\s*=\\s*`, 'i');
  val = val.replace(prefixRe, '').trim();
  return val.replace(/^["'`]+|["'`]+$/g, '').trim();
}

async function callGeminiJson(parts: unknown[], responseSchema: unknown, temperature = 0.4) {
  const apiKey = sanitizeSecret(Deno.env.get('GEMINI_API_KEY'), 'GEMINI_API_KEY');
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no configurada en Supabase Secrets.');
  }
  if (!apiKey.startsWith('AIza')) {
    throw new Error(
      'GEMINI_API_KEY no tiene formato válido de Google AI Studio (debe empezar con "AIza...", sin comillas).'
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
        'La GEMINI_API_KEY configurada fue rechazada por Google (API key not valid). Genera una llave nueva en https://aistudio.google.com/apikey (empieza con "AIza...") sin restricciones de sitio web ni comillas.'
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método no permitido' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const user = await verifySupabaseUser(authHeader);
    if (!user) {
      return jsonResponse({ error: 'Se requiere sesión válida de FitLife+.' }, 401);
    }

    const body = (await req.json()) as Record<string, unknown>;
    const action = body?.action;

    // ------------------------------------------------------------------------
    // 1. CHEF IA CONECTADO A DESPENSA REAL + MACROS RESTANTES DEL DÍA
    // ------------------------------------------------------------------------
    if (action === 'recipe') {
      const ingredients: string[] = Array.isArray(body.ingredients)
        ? body.ingredients.map(String)
        : [];
      const profile = (body.profile as Record<string, unknown>) || {};
      const remaining = (body.remainingMacros as Record<string, unknown>) || null;
      const mealPreference = String(body.mealPreference || 'cualquier comida');

      const prompt = `Eres el Chef Nutricional IA de FitLife+ en México.
Ingredientes REALES disponibles en la despensa del usuario: ${ingredients.join(', ')}.
Perfil del usuario: objetivo=${String(profile.fitness_goal || 'maintain')}, meta diaria=${String(profile.calorie_goal || 2000)} kcal, ${String(profile.protein_goal || 150)}g proteína, ${String(profile.carbs_goal || 220)}g carbos, ${String(profile.fat_goal || 70)}g grasas.
${
  remaining
    ? `Macros restantes HOY para el usuario: ${String(remaining.calories)} kcal, ${String(remaining.protein)}g proteína, ${String(remaining.carbs)}g carbos, ${String(remaining.fat)}g grasas.`
    : ''
}
Preferencia de tiempo de comida: ${mealPreference}.

REGLA ESTRICTA DE SALUBRIDAD:
- SOLO usa los ingredientes disponibles proporcionados (más condimentos básicos caseros opcionales como agua, sal, pimienta, ajo o limón si aplica).
- Si los ingredientes disponibles son predominantemente ultraprocesados/chatarra (refresco, frituras, dulces, tocino, azúcar, alcohol), no comestibles, insuficientes (< 2 alimentos sólidos) o culinariamente incoherentes para un platillo saludable, DEBES responder con canCreateHealthyRecipe=false, reason clara en español y suggestedHealthyAdditions con 1 o 2 alimentos saludables concretos que desbloquearían una buena receta.
- Si SÍ es viable una receta saludable, original y apetitosa, ajusta porciones en gramos y medidas caseras mexicanas a su objetivo y macros restantes del día.`;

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
        recipe: {
          title: parsed.title,
          description: parsed.description,
          prepTimeMin: parsed.prepTimeMin || 15,
          difficulty: parsed.difficulty === 'Media' ? 'Media' : 'Fácil',
          servings: Math.max(1, parsed.servings || 1),
          ingredients: parsed.ingredients || [],
          steps: parsed.steps || [],
          macrosPerServing: parsed.macrosPerServing,
          goalAlignment: parsed.goalAlignment || 'Ajustada a tus metas y macros restantes en FitLife+.',
          source: 'gemini_edge',
        },
      });
    }

    // ------------------------------------------------------------------------
    // 2. ESCÁNER IA DE DESPENSA / REFRIGERADOR / TICKET DEL SÚPER (VISION)
    // ------------------------------------------------------------------------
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
        [
          { text: prompt },
          { inlineData: { mimeType, data: imageBase64 } },
        ],
        schema,
        0.2
      );

      return jsonResponse(parsed);
    }

    // ------------------------------------------------------------------------
    // 3. COACH NUTRICIONAL IA SOBRE HISTORIAL REAL (SCORE Y PREDICCIONES)
    // ------------------------------------------------------------------------
    if (action === 'coach_insights') {
      const summary = body.summary || {};
      const prompt = `Eres el Coach Nutricional IA de FitLife+ en México. Analiza las métricas reales de este usuario y redacta un diagnóstico breve, empático y accionable en español mexicano.
Datos reales: ${JSON.stringify(summary)}.
Reglas: No recomiendes dietas extremas (<1200 kcal mujeres / <1500 kcal hombres) ni medicamentos. Devuelve diagnóstico concreto, 3 acciones priorizadas para subir su Score Nutricional y una alerta de hábito si aplica.`;

      const schema = {
        type: 'OBJECT',
        properties: {
          headline: { type: 'STRING' },
          diagnosis: { type: 'STRING' },
          actions: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                title: { type: 'STRING' },
                impact: { type: 'STRING' },
                detail: { type: 'STRING' },
              },
              required: ['title', 'impact', 'detail'],
            },
          },
          habitFocus: { type: 'STRING' },
        },
        required: ['headline', 'diagnosis', 'actions', 'habitFocus'],
      };

      const parsed = await callGeminiJson([{ text: prompt }], schema, 0.35);
      return jsonResponse({ ...parsed, source: 'gemini_edge' });
    }

    // ------------------------------------------------------------------------
    // 4. OPTIMIZADOR DE CARRITO IA (COMPRAS MX + NOM-051)
    // ------------------------------------------------------------------------
    if (action === 'optimize_cart') {
      const cart = body.cart || [];
      const profile = (body.profile as Record<string, unknown>) || {};
      const prompt = `Eres el asesor de compras inteligentes de FitLife+ en supermercados de México.
Meta diaria del usuario: ${String(profile.calorie_goal || 2000)} kcal, ${String(profile.protein_goal || 150)}g proteína, objetivo ${String(profile.fitness_goal || 'maintain')}.
Carrito actual: ${JSON.stringify(cart)}.
Analiza el costo en MXN, los sellos NOM-051 y la densidad proteica. Sugiere hasta 3 mejoras prácticas (cambios de presentación o alternativas reales en tiendas MX) para ahorrar o reducir sellos de advertencia.`;

      const schema = {
        type: 'OBJECT',
        properties: {
          summary: { type: 'STRING' },
          healthGrade: { type: 'STRING', enum: ['A', 'B', 'C', 'D'] },
          suggestions: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                targetProduct: { type: 'STRING' },
                swapIdea: { type: 'STRING' },
                benefit: { type: 'STRING' },
              },
              required: ['targetProduct', 'swapIdea', 'benefit'],
            },
          },
        },
        required: ['summary', 'healthGrade', 'suggestions'],
      };

      const parsed = await callGeminiJson([{ text: prompt }], schema, 0.35);
      return jsonResponse({ ...parsed, source: 'gemini_edge' });
    }

    return jsonResponse({ error: `Acción no soportada: ${String(action)}` }, 400);
  } catch (err) {
    console.error('[fitlife-ai]', err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Error interno en fitlife-ai' },
      500
    );
  }
});
