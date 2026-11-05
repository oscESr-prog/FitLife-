-- ==============================================================================
-- CATÁLOGO DE ALIMENTOS VERIFICADOS (FITLIFE+ VERIFIED FOODS)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.verified_foods (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    brand TEXT DEFAULT 'Genérico',
    serving_size_g NUMERIC(7,2) DEFAULT 100 CHECK (serving_size_g > 0),
    calories NUMERIC(7,2) NOT NULL CHECK (calories >= 0),
    protein NUMERIC(6,2) NOT NULL CHECK (protein >= 0),
    carbs NUMERIC(6,2) NOT NULL CHECK (carbs >= 0),
    fat NUMERIC(6,2) NOT NULL CHECK (fat >= 0),
    keywords TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Índices para búsqueda rápida
CREATE INDEX IF NOT EXISTS idx_verified_foods_category ON public.verified_foods(category);
CREATE INDEX IF NOT EXISTS idx_verified_foods_name ON public.verified_foods USING gin (to_tsvector('spanish', name));

-- RLS (Row Level Security): Lectura pública permitida para todos los usuarios
ALTER TABLE public.verified_foods ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'verified_foods' AND policyname = 'verified_foods_read_public'
    ) THEN
        CREATE POLICY "verified_foods_read_public" 
            ON public.verified_foods 
            FOR SELECT 
            USING (true);
    END IF;
END $$;

-- Inserción de catálogo de alimentos base
INSERT INTO public.verified_foods (id, name, category, brand, serving_size_g, calories, protein, carbs, fat, keywords)
VALUES
  ('vf-pollo-pechuga-plancha', 'Pechuga de pollo a la plancha', 'Aves y Carnes', 'Genérico', 100, 165, 31.0, 0.0, 3.6, ARRAY['pollo', 'pechuga', 'filete', 'asada', 'plancha', 'chicken']),
  ('vf-pollo-pechuga-cruda', 'Pechuga de pollo cruda', 'Aves y Carnes', 'Genérico', 100, 120, 22.5, 0.0, 2.6, ARRAY['pollo', 'pechuga', 'crudo', 'cruda']),
  ('vf-pollo-muslo-sin-piel', 'Muslo de pollo cocido (sin piel)', 'Aves y Carnes', 'Genérico', 100, 179, 25.0, 0.0, 8.5, ARRAY['pollo', 'muslo', 'pierna', 'asado']),
  ('vf-pavo-pechuga', 'Pechuga de pavo asada / cocida', 'Aves y Carnes', 'Genérico', 100, 135, 30.0, 0.0, 1.0, ARRAY['pavo', 'pechuga', 'turkey']),
  ('vf-jamon-pavo', 'Jamón de pavo bajo en grasa', 'Aves y Carnes', 'Genérico', 100, 90, 17.0, 3.0, 1.5, ARRAY['jamon', 'pavo', 'embutido', 'sandwich']),
  ('vf-carne-molida-90-10', 'Carne molida de res magra (90/10)', 'Aves y Carnes', 'Genérico', 100, 176, 26.0, 0.0, 10.0, ARRAY['carne', 'res', 'molida', 'picada', 'magra', 'beef']),
  ('vf-carne-molida-80-20', 'Carne molida de res estándar (80/20)', 'Aves y Carnes', 'Genérico', 100, 254, 24.0, 0.0, 17.0, ARRAY['carne', 'res', 'molida', 'picada', 'beef']),
  ('vf-bistec-res-plancha', 'Bistec / Filete de res a la plancha', 'Aves y Carnes', 'Genérico', 100, 198, 28.5, 0.0, 9.0, ARRAY['carne', 'res', 'bistec', 'filete', 'ternera', 'steak']),
  ('vf-cerdo-lomo-plancha', 'Lomo de cerdo magro a la plancha', 'Aves y Carnes', 'Genérico', 100, 143, 26.2, 0.0, 3.5, ARRAY['cerdo', 'lomo', 'puerco', 'magro']),
  ('vf-jamon-serrano', 'Jamón serrano / ibérico', 'Aves y Carnes', 'Genérico', 100, 241, 31.0, 0.5, 13.0, ARRAY['jamon', 'serrano', 'iberico', 'curado']),
  ('vf-tocino-cerdo', 'Tocino / Panceta de cerdo cocido', 'Aves y Carnes', 'Genérico', 100, 541, 37.0, 1.4, 42.0, ARRAY['tocino', 'bacon', 'panceta']),
  ('vf-atun-agua', 'Atún en agua enlatado (escurrido)', 'Pescados y Mariscos', 'Genérico', 100, 116, 26.0, 0.0, 1.0, ARRAY['atun', 'tuna', 'agua', 'lata', 'pescado', 'dolores']),
  ('vf-atun-aceite', 'Atún en aceite enlatado (escurrido)', 'Pescados y Mariscos', 'Genérico', 100, 198, 29.0, 0.0, 8.2, ARRAY['atun', 'tuna', 'aceite', 'lata']),
  ('vf-salmon-plancha', 'Filete de salmón a la plancha', 'Pescados y Mariscos', 'Genérico', 100, 206, 22.0, 0.0, 12.3, ARRAY['salmon', 'pescado', 'filete', 'omega 3']),
  ('vf-tilapia-merluza', 'Filete de tilapia / merluza cocida', 'Pescados y Mariscos', 'Genérico', 100, 96, 20.1, 0.0, 1.7, ARRAY['tilapia', 'merluza', 'pescado', 'blanco']),
  ('vf-camaron-cocido', 'Camarones / Gambas cocidas', 'Pescados y Mariscos', 'Genérico', 100, 99, 24.0, 0.2, 0.3, ARRAY['camaron', 'camarones', 'gambas', 'mariscos']),
  ('vf-sardina-enlatada', 'Sardinas en salsa de tomate enlatadas', 'Pescados y Mariscos', 'Genérico', 100, 185, 21.0, 1.0, 11.0, ARRAY['sardina', 'sardinas', 'pescado']),
  ('vf-huevo-entero-cocido', 'Huevo entero cocido (huevo duro)', 'Huevos', 'Genérico', 100, 155, 13.0, 1.1, 11.0, ARRAY['huevo', 'cocido', 'duro', 'entero', 'egg']),
  ('vf-huevo-revuelto', 'Huevo entero revuelto', 'Huevos', 'Genérico', 100, 166, 11.0, 1.6, 12.0, ARRAY['huevo', 'revuelto', 'desayuno']),
  ('vf-huevo-frito', 'Huevo entero estrellado / frito', 'Huevos', 'Genérico', 100, 196, 14.0, 0.8, 15.0, ARRAY['huevo', 'frito', 'estrellado']),
  ('vf-claras-huevo', 'Claras de huevo cocidas / pasteurizadas', 'Huevos', 'Genérico', 100, 52, 11.0, 0.7, 0.2, ARRAY['claras', 'clara', 'huevo', 'egg whites']),
  ('vf-yogur-griego-0', 'Yogur griego natural 0% grasa (sin azúcar)', 'Lácteos', 'Genérico', 100, 59, 10.2, 3.6, 0.4, ARRAY['yogur', 'yogurt', 'griego', 'fage', 'chobani', 'oikos']),
  ('vf-yogur-natural-entero', 'Yogur natural entero sin azúcar', 'Lácteos', 'Genérico', 100, 61, 3.5, 4.7, 3.3, ARRAY['yogur', 'yogurt', 'natural', 'entero']),
  ('vf-queso-cottage-light', 'Queso cottage bajo en grasa', 'Lácteos', 'Genérico', 100, 72, 12.4, 3.4, 1.0, ARRAY['queso', 'cottage', 'requeson', 'light']),
  ('vf-queso-panela', 'Queso panela / queso fresco', 'Lácteos', 'Genérico', 100, 180, 18.0, 3.0, 10.5, ARRAY['queso', 'panela', 'fresco', 'blanco']),
  ('vf-queso-mozzarella', 'Queso mozzarella rallado', 'Lácteos', 'Genérico', 100, 280, 28.0, 3.1, 17.0, ARRAY['queso', 'mozzarella', 'pizza']),
  ('vf-queso-parmesano', 'Queso parmesano rallado', 'Lácteos', 'Genérico', 100, 431, 38.5, 4.1, 28.6, ARRAY['queso', 'parmesano']),
  ('vf-leche-entera', 'Leche de vaca entera', 'Lácteos', 'Genérico', 100, 61, 3.2, 4.8, 3.3, ARRAY['leche', 'entera', 'milk']),
  ('vf-leche-descremada', 'Leche de vaca descremada / desnatada', 'Lácteos', 'Genérico', 100, 34, 3.4, 5.0, 0.1, ARRAY['leche', 'descremada', 'desnatada', 'light']),
  ('vf-leche-deslactosada-light', 'Leche deslactosada light', 'Lácteos', 'Genérico', 100, 38, 3.2, 4.8, 0.8, ARRAY['leche', 'deslactosada', 'light', 'lala']),
  ('vf-leche-almendras-sin-azucar', 'Bebida / Leche de almendras (sin azúcar)', 'Lácteos', 'Genérico', 100, 15, 0.6, 0.3, 1.2, ARRAY['leche', 'almendras', 'vegetal']),
  ('vf-arroz-blanco-cocido', 'Arroz blanco cocido', 'Cereales y Tubérculos', 'Genérico', 100, 130, 2.7, 28.2, 0.3, ARRAY['arroz', 'blanco', 'cocido', 'rice']),
  ('vf-arroz-integral-cocido', 'Arroz integral cocido', 'Cereales y Tubérculos', 'Genérico', 100, 112, 2.6, 23.5, 0.9, ARRAY['arroz', 'integral', 'cocido']),
  ('vf-avena-hojuelas-seca', 'Avena en hojuelas (seca / cruda)', 'Cereales y Tubérculos', 'Genérico', 100, 389, 16.9, 66.3, 6.9, ARRAY['avena', 'hojuelas', 'oatmeal', 'quaker']),
  ('vf-papa-cocida', 'Papa / Patata cocida / al horno', 'Cereales y Tubérculos', 'Genérico', 100, 87, 1.9, 20.1, 0.1, ARRAY['papa', 'patata', 'cocida', 'horno']),
  ('vf-camote-cocido', 'Camote / Batata dulce cocida', 'Cereales y Tubérculos', 'Genérico', 100, 86, 1.6, 20.1, 0.1, ARRAY['camote', 'batata', 'boniato']),
  ('vf-pasta-cocida', 'Pasta / Espagueti cocido al dente', 'Cereales y Tubérculos', 'Genérico', 100, 158, 5.8, 30.9, 0.9, ARRAY['pasta', 'espagueti', 'fideos']),
  ('vf-pan-integral', 'Pan integral de molde', 'Cereales y Tubérculos', 'Genérico', 100, 247, 13.0, 41.3, 3.4, ARRAY['pan', 'integral', 'bimbo']),
  ('vf-pan-blanco', 'Pan blanco / bolillo / baguette', 'Cereales y Tubérculos', 'Genérico', 100, 265, 9.0, 49.0, 3.2, ARRAY['pan', 'blanco', 'bolillo']),
  ('vf-tortilla-maiz', 'Tortilla de maíz nixtamalizado', 'Cereales y Tubérculos', 'Genérico', 100, 218, 5.7, 45.0, 2.8, ARRAY['tortilla', 'maiz', 'tacos']),
  ('vf-tortilla-harina', 'Tortilla de harina de trigo', 'Cereales y Tubérculos', 'Genérico', 100, 310, 8.0, 50.0, 8.0, ARRAY['tortilla', 'harina']),
  ('vf-frijoles-negros', 'Frijoles negros cocidos', 'Legumbres', 'Genérico', 100, 132, 8.9, 23.7, 0.5, ARRAY['frijol', 'frijoles', 'negros', 'caraotas']),
  ('vf-lentejas-cocidas', 'Lentejas cocidas', 'Legumbres', 'Genérico', 100, 116, 9.0, 20.1, 0.4, ARRAY['lentejas', 'lenteja', 'legumbre']),
  ('vf-garbanzos-cocidos', 'Garbanzos cocidos', 'Legumbres', 'Genérico', 100, 164, 8.9, 27.4, 2.6, ARRAY['garbanzo', 'garbanzos', 'hummus']),
  ('vf-platano-banana', 'Plátano / Banana madura', 'Frutas', 'Genérico', 100, 89, 1.1, 22.8, 0.3, ARRAY['platano', 'banana', 'banano', 'fruta']),
  ('vf-manzana-con-piel', 'Manzana fresca (roja o verde)', 'Frutas', 'Genérico', 100, 52, 0.3, 13.8, 0.2, ARRAY['manzana', 'apple', 'fruta']),
  ('vf-fresa-frutilla', 'Fresas / Frutillas frescas', 'Frutas', 'Genérico', 100, 32, 0.7, 7.7, 0.3, ARRAY['fresa', 'fresas', 'frutilla']),
  ('vf-arandanos-frescos', 'Arándanos frescos (Blueberries)', 'Frutas', 'Genérico', 100, 57, 0.7, 14.5, 0.3, ARRAY['arandano', 'arandanos', 'blueberries']),
  ('vf-aguacate-palta', 'Aguacate / Palta Hass', 'Verduras', 'Genérico', 100, 160, 2.0, 8.5, 14.7, ARRAY['aguacate', 'palta', 'avocado', 'grasa saludable']),
  ('vf-brocoli-cocido', 'Brócoli cocido al vapor', 'Verduras', 'Genérico', 100, 35, 2.4, 7.2, 0.4, ARRAY['brocoli', 'verdura']),
  ('vf-espinaca-fresca', 'Espinacas frescas o cocidas', 'Verduras', 'Genérico', 100, 23, 2.9, 3.6, 0.4, ARRAY['espinaca', 'espinacas', 'ensalada']),
  ('vf-aceite-oliva-extra', 'Aceite de oliva virgen extra', 'Grasas Saludables', 'Genérico', 100, 884, 0.0, 0.0, 100.0, ARRAY['aceite', 'oliva', 'aove', 'grasa']),
  ('vf-mantequilla-mani-natural', 'Mantequilla de maní / cacahuate (100% natural)', 'Grasas Saludables', 'Genérico', 100, 588, 25.0, 20.0, 50.0, ARRAY['crema', 'mantequilla', 'mani', 'cacahuate', 'peanut butter']),
  ('vf-almendras-naturales', 'Almendras naturales crudas', 'Grasas Saludables', 'Genérico', 100, 579, 21.2, 21.6, 49.9, ARRAY['almendras', 'almonds', 'frutos secos']),
  ('vf-whey-protein-isolate', 'Proteína Whey Aislada (Isolate 90%)', 'Suplementos', 'Genérico', 100, 370, 90.0, 1.0, 1.0, ARRAY['proteina', 'whey', 'isolate', 'aislado', 'batido']),
  ('vf-creatina-monohidrato', 'Creatina Monohidrato pura', 'Suplementos', 'Genérico', 100, 0, 0.0, 0.0, 0.0, ARRAY['creatina', 'creapure', 'monohidrato'])
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  brand = EXCLUDED.brand,
  serving_size_g = EXCLUDED.serving_size_g,
  calories = EXCLUDED.calories,
  protein = EXCLUDED.protein,
  carbs = EXCLUDED.carbs,
  fat = EXCLUDED.fat,
  keywords = EXCLUDED.keywords;
