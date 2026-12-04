-- ==============================================================================
-- FitLife+ Web — Extensión de Esquema Supabase v2 (100% No Destructiva e Idempotente)
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> Run
-- Compatible con FitLife+ Mobile v1.0.3 (no altera tablas ni RLS existentes)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 0. Garantizar columna weight_kg en profiles (por si no se ejecutó add-biometrics-to-profiles.sql)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS weight_kg NUMERIC(5,2);

-- ==============================================================================
-- 1. HISTORIAL DE PESO CORPORAL (weight_logs) + TRIGGER AUTOMÁTICO DESDE MÓVIL
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_kg NUMERIC(5,2) NOT NULL CHECK (weight_kg > 20 AND weight_kg < 400),
  logged_date DATE NOT NULL DEFAULT CURRENT_DATE,
  source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('mobile_sync', 'web')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT unique_weight_log_user_date UNIQUE (user_id, logged_date)
);

CREATE INDEX IF NOT EXISTS idx_weight_logs_user_date
  ON public.weight_logs (user_id, logged_date DESC);

ALTER TABLE public.weight_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "weight_logs_select_own" ON public.weight_logs;
CREATE POLICY "weight_logs_select_own" ON public.weight_logs FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "weight_logs_insert_own" ON public.weight_logs;
CREATE POLICY "weight_logs_insert_own" ON public.weight_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "weight_logs_update_own" ON public.weight_logs;
CREATE POLICY "weight_logs_update_own" ON public.weight_logs FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "weight_logs_delete_own" ON public.weight_logs;
CREATE POLICY "weight_logs_delete_own" ON public.weight_logs FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.sync_profile_weight_to_weight_logs()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.weight_kg IS NOT NULL
     AND NEW.weight_kg > 20
     AND NEW.weight_kg < 400
     AND (TG_OP = 'INSERT' OR NEW.weight_kg IS DISTINCT FROM OLD.weight_kg)
  THEN
    INSERT INTO public.weight_logs (user_id, weight_kg, logged_date, source)
    VALUES (NEW.id, NEW.weight_kg, CURRENT_DATE, 'mobile_sync')
    ON CONFLICT (user_id, logged_date)
    DO UPDATE SET
      weight_kg = EXCLUDED.weight_kg,
      source = 'mobile_sync';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_profile_weight ON public.profiles;
CREATE TRIGGER trg_sync_profile_weight
  AFTER INSERT OR UPDATE OF weight_kg ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_weight_to_weight_logs();

-- ==============================================================================
-- 2. BLOG PÚBLICO FITLIFE+ (blog_posts)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('alimentacion', 'recomendaciones', 'fitlife')),
  excerpt TEXT NOT NULL,
  content_md TEXT NOT NULL,
  read_time_min INTEGER NOT NULL DEFAULT 5 CHECK (read_time_min > 0),
  author_name TEXT NOT NULL DEFAULT 'Equipo Editorial FitLife+',
  tags TEXT[] NOT NULL DEFAULT '{}',
  featured BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON public.blog_posts (category);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON public.blog_posts (published_at DESC);

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "blog_posts_read_public" ON public.blog_posts;
CREATE POLICY "blog_posts_read_public" ON public.blog_posts FOR SELECT USING (true);

INSERT INTO public.blog_posts (slug, title, category, excerpt, content_md, read_time_min, author_name, tags, featured, published_at)
VALUES
  (
    'guia-sellos-nom-051-mexico',
    'Guía definitiva de los sellos NOM-051 en México: lee etiquetas como experto',
    'alimentacion',
    'Aprende qué umbrales activan cada octágono negro en el súper mexicano y por qué un alimento natural como las almendras o los cacahuates puede tener alta densidad calórica sin ser ultraprocesado.',
    E'## ¿Por qué existen los sellos de advertencia NOM-051?\n\nDesde su entrada en vigor en México, la norma **NOM-051-SCFI/SSA1** transformó la forma en la que evaluamos cualquier producto empacado en pasillos de supermercados y clubes de precios. Los octágonos negros evalúan los nutrientes críticos por cada **100 g en sólidos** o **100 ml en líquidos**.\n\n### Los 4 umbrales principales que debes dominar\n\n- **Exceso Calorías:** ≥ 275 kcal por cada 100 g en alimentos sólidos (o ≥ 70 kcal en líquidos).\n- **Exceso Azúcares:** ≥ 10% del total de energía proveniente de azúcares libres.\n- **Exceso Grasas Saturadas:** ≥ 10% del total de energía proveniente de grasas saturadas.\n- **Exceso Sodio:** ≥ 300 mg por cada 100 g en sólidos (o ≥ 45 mg en bebidas sin calorías).\n\n### El matiz clave para tus objetivos en FitLife+\n\nNo todos los alimentos con calorías densas son enemigos. Por ejemplo, el aceite de oliva virgen extra, los cacahuates naturales o las almendras tienen alta densidad energética, pero aportan grasas insaturadas y micronutrientes esenciales. Lo importante es distinguir **alimentos base mínimamente procesados** de **ultraprocesados con azúcares añadidos y sodio excesivo**.\n\n### Consejo práctico al hacer el súper\n\nBusca cualquier producto en la sección **Compras MX** de FitLife+: consulta precios reales en tiendas mexicanas y revisa al instante su etiqueta nutrimental y sellos NOM-051 antes de agregarlo a tu lista.',
    6,
    'Dra. Mariana Morales · Nutrición Clínica',
    ARRAY['NOM-051', 'Etiquetado', 'México', 'Supermercado'],
    true,
    NOW() - INTERVAL '1 day'
  ),
  (
    'macronutrientes-explicados-proteina-carbos-grasas',
    'Proteína, carbohidratos y grasas: la proporción exacta según tu meta',
    'alimentacion',
    'Descubre cómo la fórmula Mifflin-St Jeor define tus calorías de mantenimiento y cómo ajustar tus gramos diarios para definición, recomposición o volumen limpio.',
    E'## Más allá de contar calorías\n\nDos dietas de 2,000 kcal producen resultados corporales muy distintos según su reparto de macronutrientes. En **FitLife+**, el cálculo se apoya en tu Tasa Metabólica Basal (Mifflin-St Jeor), tu factor de actividad y tu objetivo actual.\n\n### 1. Proteína: el ancla muscular (4 kcal/g)\n\nMantener un aporte cercano a **1.8 – 2.2 g por kg de peso corporal** protege tu masa magra durante un déficit calórico y aporta el mayor efecto térmico y de saciedad.\n\n### 2. Grasas saludables: soporte hormonal (9 kcal/g)\n\nUn piso saludable ronda **0.8 – 1.0 g por kg de peso**, priorizando aguacate, aceite de oliva, huevo entero, salmón y frutos secos naturales.\n\n### 3. Carbohidratos: combustible de rendimiento (4 kcal/g)\n\nCompletan tu presupuesto energético diario. Avena, arroz, tortilla de maíz nixtamalizado, frijoles, papa y fruta entera sostienen entrenamientos intensos y recuperación.\n\n### Revisa tu equilibrio en tu Score Nutricional\n\nEn la sección **Score Nutricional** de FitLife+ puedes auditar tus **4 pilares** y recibir recomendaciones personalizadas de tu Coach IA.',
    5,
    'Lic. Andrés Herrera · Nutrición Deportiva',
    ARRAY['Macros', 'Proteína', 'Mifflin-St Jeor', 'Déficit'],
    false,
    NOW() - INTERVAL '3 days'
  ),
  (
    'meal-prep-mexico-clubes-vs-supermercados',
    'Meal Prep inteligente en México: ahorra hasta 35% combinando tiendas',
    'recomendaciones',
    'Cómo elegir entre presentaciones familiares de Costco, Sam''s Club y City Club frente al menudeo en Bodega Aurrera, Chedraui, Walmart, Soriana y H-E-B.',
    E'## Comprar sano no tiene por qué ser caro\n\nUno de los mayores mitos de la nutrición es que comer alto en proteína rompe el presupuesto mensual. La clave está en medir el **costo por cada 100 g de proteína útil** y elegir el canal correcto para cada grupo de alimentos.\n\n### Qué conviene comprar en Club de Precios (Costco, Sam''s Club, City Club)\n\n- **Proteína congelada o en multipack:** Pechuga de pollo en bolsa familiar, claras pasteurizadas en caja y atún en paquetes de 8 a 12 latas.\n- **Granos secos y grasas estables:** Avena en presentaciones grandes, aceite de oliva y frutos secos naturales.\n\n### Qué conviene comprar en Supermercado semanal (Bodega Aurrera, Chedraui, Walmart, Soriana, H-E-B)\n\n- **Frescos perecederos:** Espinaca, brócoli, jitomate, nopales, plátano, fresas y queso panela fresco para evitar mermas.\n- **Compras de reposición rápida:** Tortillas de maíz, pan integral y yogur griego de rotación semanal.\n\n### Mide tu cobertura nutricional real\n\nEn **Compras MX** puedes buscar cualquier alimento en tiempo real, ver cuánto cubre de tu meta calórica y proteica y pasar tus productos comprados directamente a **Mi Despensa**.',
    7,
    'Equipo Editorial FitLife+',
    ARRAY['Meal Prep', 'Ahorro', 'Costco', 'Bodega Aurrera'],
    false,
    NOW() - INTERVAL '5 days'
  ),
  (
    'saciedad-en-deficit-calorico-sin-hambre',
    '7 estrategias respaldadas por ciencia para mantener saciedad en déficit',
    'recomendaciones',
    'Reduce los antojos nocturnos combinando volumen alimentario, fibra soluble, timing de proteína y un buen descanso sin dietas restrictivas extremas.',
    E'## El éxito de un plan nutricional es la adherencia\n\nLa mayoría de los planes de pérdida de grasa no fallan por matemática, sino por **hambre acumulada**. Estas siete palancas te permiten sostener un déficit moderado (-15% a -20%) con energía estable:\n\n1. **Abre el día con 30 g de proteína:** Huevos con claras, yogur griego 0% o queso cottage estabilizan la glucosa matutina.\n2. **Prioriza volumen de baja densidad energética:** Suma 150–200 g de verduras fibrosas (brócoli, espinaca, pepino, calabacita) a comida y cena.\n3. **Elige carbohidratos con matriz intacta:** Papa cocida, avena en hojuelas, frijoles y lentejas sacian mucho más que harinas refinadas.\n4. **Hidratación previa a las comidas:** Un vaso grande de agua antes de comer mejora las señales de plenitud.\n5. **Evita calorías líquidas innecesarias:** Reserva tus calorías para comida masticable.\n6. **Estructura en 3 a 4 tiempos estables:** Saltarte comidas suele disparar excesos nocturnos.\n7. **Protege tus 7–8 horas de sueño:** Dormir poco eleva la grelina (hormona del hambre) al día siguiente.',
    5,
    'Dra. Mariana Morales · Nutrición Clínica',
    ARRAY['Saciedad', 'Déficit', 'Hábitos', 'Fibra'],
    false,
    NOW() - INTERVAL '8 days'
  ),
  (
    'hidratacion-fibra-descanso-score-nutricional',
    'Cómo subir tu Score Nutricional por encima de 85 puntos de forma sostenible',
    'recomendaciones',
    'Entiende los 4 pilares de evaluación en FitLife+ y cómo pequeños ajustes en tus días de fin de semana disparan tu constancia mensual.',
    E'## Constancia imperfecta vence a la perfección de 3 días\n\nAl analizar los patrones históricos de registro, el patrón más común es excelente adherencia de lunes a jueves seguida por caídas abruptas de proteína y exceso calórico entre viernes y domingo.\n\n### Los 4 pilares de tu Score FitLife+ (0–100)\n\n- **Precisión Calórica (35 pts):** Mantente dentro de ±5% a ±10% de tu objetivo diario.\n- **Meta de Proteína (30 pts):** Alcanza entre 90% y 115% de tus gramos diarios recomendados.\n- **Equilibrio Carbos / Grasas (20 pts):** Evita jornadas extremas con exceso de grasa saturada y falta de carbohidratos complejos.\n- **Constancia y Reparto (15 pts):** Registra tus comidas con regularidad en al menos 3 tiempos equilibrados.\n\n### Plan de acción de fin de semana\n\nMantén actualizada **Mi Despensa** y usa **Chef IA & Recetas** para resolver cenas rápidas en 15 minutos con los ingredientes reales que tienes en casa y las calorías que te restan en el día.',
    4,
    'Equipo Editorial FitLife+',
    ARRAY['Score Nutricional', 'Constancia', 'Productividad'],
    false,
    NOW() - INTERVAL '11 days'
  ),
  (
    'ecosistema-fitlife-plus-app-movil-y-web',
    'FitLife+ en tu celular y en la web: tu ecosistema integral de nutrición inteligente',
    'fitlife',
    'Registra tus comidas en segundos desde tu celular con Pequeño Fit y analiza tendencias, predicciones de peso, tu despensa real, compras en México y recetas con IA desde la web.',
    E'## Un solo inicio de sesión, dos experiencias pensadas para cada momento\n\nConstruimos **FitLife+** con una filosofía clara: el registro diario debe ser ultrarrápido en tu celular, mientras que la planificación estratégica y analítica merece la amplitud visual de nuestra aplicación web.\n\n### Lo que amas de la App Móvil FitLife+\n\n- **Registro en segundos:** Catálogo verificado de alimentos y recálculo automático por gramos.\n- **Pequeño Fit / Pequeña Fit:** Tu coach nutricional con guardrails de seguridad fisiológica.\n- **Rutinas de ejercicio y red social:** Comparte progreso y mantén tu motivación en comunidad.\n\n### Lo que potencia FitLife+ Web\n\n- **Gráficas históricas y predicciones:** Proyección de peso a 14, 30 y 60 días basada en tu balance real y regresión lineal.\n- **Top 10 de tus alimentos reales y Score de 4 pilares:** Con análisis personalizado de Coach IA.\n- **Compras MX en tiempo real:** Busca cualquier alimento en tiendas mexicanas con etiqueta NOM-051 y optimizador IA.\n- **Mi Despensa + Chef IA:** Escanea fotos de tu refri o ticket y genera recetas saludables ajustadas a lo que realmente tienes en casa.\n\n> **Pronto en Play Store:** Estamos afinando los últimos detalles del lanzamiento oficial en Google Play. Si ya cuentas con tu cuenta de FitLife+, inicia sesión en la web con tu mismo correo y contraseña.',
    5,
    'Equipo Producto FitLife+',
    ARRAY['FitLife+', 'Ecosistema', 'Lanzamiento', 'Pronto en Play Store'],
    false,
    NOW() - INTERVAL '2 days'
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  excerpt = EXCLUDED.excerpt,
  content_md = EXCLUDED.content_md,
  read_time_min = EXCLUDED.read_time_min,
  author_name = EXCLUDED.author_name,
  tags = EXCLUDED.tags,
  featured = EXCLUDED.featured;

-- ==============================================================================
-- 3. DESPENSA REAL DEL USUARIO (user_pantry_items) — NUEVA EN v2
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.user_pantry_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand TEXT,
  quantity_g NUMERIC(8,2) NOT NULL DEFAULT 100 CHECK (quantity_g >= 0),
  unit_label TEXT NOT NULL DEFAULT '1 porción',
  category TEXT NOT NULL DEFAULT 'General',
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'low', 'out')),
  nutrition_per_100g JSONB NOT NULL DEFAULT '{}'::jsonb,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('shopping_list', 'manual', 'ai_scan')),
  client_mutation_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_user_pantry_user_status
  ON public.user_pantry_items (user_id, status, updated_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_pantry_mutation_id
  ON public.user_pantry_items (user_id, client_mutation_id)
  WHERE client_mutation_id IS NOT NULL;

ALTER TABLE public.user_pantry_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_pantry_own_all" ON public.user_pantry_items;
CREATE POLICY "user_pantry_own_all" ON public.user_pantry_items
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 4. CACHÉ DE PRECIOS REALES EN TIENDAS MX (product_price_cache) — NUEVA EN v2
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.product_price_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key TEXT NOT NULL UNIQUE,
  query TEXT NOT NULL,
  store_chain TEXT NOT NULL DEFAULT 'all',
  city TEXT NOT NULL DEFAULT 'México',
  provider TEXT NOT NULL DEFAULT 'serper',
  results JSONB NOT NULL DEFAULT '[]'::jsonb,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()) + INTERVAL '24 hours'
);

CREATE INDEX IF NOT EXISTS idx_product_price_cache_expires
  ON public.product_price_cache (expires_at DESC);

ALTER TABLE public.product_price_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_price_cache_read_public" ON public.product_price_cache;
CREATE POLICY "product_price_cache_read_public" ON public.product_price_cache
  FOR SELECT USING (true);

-- ==============================================================================
-- 5. CACHÉ DE INSIGHTS DE COACH IA (ai_insights_cache) — NUEVA EN v2
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.ai_insights_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  insight_type TEXT NOT NULL CHECK (insight_type IN ('coach_score', 'coach_predictions', 'cart_optimization')),
  period_key TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()) + INTERVAL '12 hours',
  CONSTRAINT unique_ai_insight_user_type_period UNIQUE (user_id, insight_type, period_key)
);

ALTER TABLE public.ai_insights_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ai_insights_own_all" ON public.ai_insights_cache;
CREATE POLICY "ai_insights_own_all" ON public.ai_insights_cache
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 6. LISTAS DE COMPRAS GUARDADAS (shopping_lists + shopping_list_items)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.shopping_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  store_chain TEXT NOT NULL DEFAULT 'mixto',
  total_estimated_mxn NUMERIC(10,2) NOT NULL DEFAULT 0,
  client_mutation_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.shopping_lists
  ADD COLUMN IF NOT EXISTS client_mutation_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_shopping_lists_mutation_id
  ON public.shopping_lists (user_id, client_mutation_id)
  WHERE client_mutation_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.shopping_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shopping_list_id UUID NOT NULL REFERENCES public.shopping_lists(id) ON DELETE CASCADE,
  store_product_id TEXT,
  product_name TEXT NOT NULL,
  store_chain TEXT NOT NULL,
  brand TEXT,
  package_label TEXT,
  package_weight_g NUMERIC(8,2) NOT NULL DEFAULT 100 CHECK (package_weight_g > 0),
  units INTEGER NOT NULL DEFAULT 1 CHECK (units > 0),
  estimated_price_mxn NUMERIC(8,2) NOT NULL DEFAULT 0,
  product_url TEXT,
  image_url TEXT,
  calories_100g NUMERIC(7,2) NOT NULL DEFAULT 0,
  protein_100g NUMERIC(6,2) NOT NULL DEFAULT 0,
  carbs_100g NUMERIC(6,2) NOT NULL DEFAULT 0,
  sugars_100g NUMERIC(6,2) NOT NULL DEFAULT 0,
  fat_100g NUMERIC(6,2) NOT NULL DEFAULT 0,
  sat_fat_100g NUMERIC(6,2) NOT NULL DEFAULT 0,
  fiber_100g NUMERIC(6,2) NOT NULL DEFAULT 0,
  sodium_mg_100g NUMERIC(7,2) NOT NULL DEFAULT 0,
  is_liquid BOOLEAN NOT NULL DEFAULT false,
  checked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.shopping_list_items
  ADD COLUMN IF NOT EXISTS product_url TEXT,
  ADD COLUMN IF NOT EXISTS image_url TEXT;

CREATE INDEX IF NOT EXISTS idx_shopping_lists_user ON public.shopping_lists (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shopping_list_items_list ON public.shopping_list_items (shopping_list_id);

ALTER TABLE public.shopping_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_list_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shopping_lists_own_all" ON public.shopping_lists;
CREATE POLICY "shopping_lists_own_all" ON public.shopping_lists
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "shopping_list_items_own_all" ON public.shopping_list_items;
CREATE POLICY "shopping_list_items_own_all" ON public.shopping_list_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.shopping_lists sl
      WHERE sl.id = shopping_list_items.shopping_list_id
        AND sl.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.shopping_lists sl
      WHERE sl.id = shopping_list_items.shopping_list_id
        AND sl.user_id = auth.uid()
    )
  );

-- ==============================================================================
-- 7. RECETAS SALUDABLES GUARDADAS (saved_recipes)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.saved_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  prep_time_min INTEGER NOT NULL DEFAULT 15,
  difficulty TEXT NOT NULL DEFAULT 'Fácil',
  servings INTEGER NOT NULL DEFAULT 1 CHECK (servings > 0),
  ingredients_used JSONB NOT NULL DEFAULT '[]'::jsonb,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  calories_per_serving NUMERIC(7,2) NOT NULL DEFAULT 0,
  protein_per_serving NUMERIC(6,2) NOT NULL DEFAULT 0,
  carbs_per_serving NUMERIC(6,2) NOT NULL DEFAULT 0,
  fat_per_serving NUMERIC(6,2) NOT NULL DEFAULT 0,
  fiber_per_serving NUMERIC(6,2) NOT NULL DEFAULT 0,
  sodium_mg_per_serving NUMERIC(7,2) NOT NULL DEFAULT 0,
  goal_alignment TEXT,
  client_mutation_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.saved_recipes
  ADD COLUMN IF NOT EXISTS client_mutation_id TEXT;

CREATE INDEX IF NOT EXISTS idx_saved_recipes_user ON public.saved_recipes (user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_recipes_mutation_id
  ON public.saved_recipes (user_id, client_mutation_id)
  WHERE client_mutation_id IS NOT NULL;

ALTER TABLE public.saved_recipes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "saved_recipes_own_all" ON public.saved_recipes;
CREATE POLICY "saved_recipes_own_all" ON public.saved_recipes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Recargar caché de esquema de PostgREST
NOTIFY pgrst, 'reload schema';
