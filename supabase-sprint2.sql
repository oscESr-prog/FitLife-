-- ==============================================================================
-- SPRINT 2: TABLAS NORMALIZADAS DE MEALS, MEAL_ITEMS Y OBJETIVOS EN PROFILES
-- ==============================================================================

-- 1. Añadir objetivos diarios a la tabla profiles
ALTER TABLE public.profiles 
    ADD COLUMN IF NOT EXISTS calorie_goal INTEGER DEFAULT 2000,
    ADD COLUMN IF NOT EXISTS protein_goal NUMERIC(6,1) DEFAULT 150,
    ADD COLUMN IF NOT EXISTS carbs_goal NUMERIC(6,1) DEFAULT 250,
    ADD COLUMN IF NOT EXISTS fat_goal NUMERIC(6,1) DEFAULT 70;

-- 2. Tabla padre: meals (Comidas agrupadas por fecha y tipo)
CREATE TABLE IF NOT EXISTS public.meals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    type public.meal_type NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_user_date_meal UNIQUE (user_id, date, type)
);

-- 3. Tabla hija: meal_items (Alimentos registrados dentro de una comida)
CREATE TABLE IF NOT EXISTS public.meal_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meal_id UUID NOT NULL REFERENCES public.meals(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    brand TEXT,
    quantity NUMERIC(7,2) NOT NULL CHECK (quantity > 0),
    calories NUMERIC(7,2) NOT NULL CHECK (calories >= 0),
    protein NUMERIC(6,2) NOT NULL CHECK (protein >= 0),
    carbs NUMERIC(6,2) NOT NULL CHECK (carbs >= 0),
    fat NUMERIC(6,2) NOT NULL CHECK (fat >= 0),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. Índices para consultas rápidas de resumen diario
CREATE INDEX IF NOT EXISTS idx_meals_user_date ON public.meals (user_id, date);
CREATE INDEX IF NOT EXISTS idx_meal_items_meal_id ON public.meal_items (meal_id);

-- 5. Habilitar Row Level Security
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_items ENABLE ROW LEVEL SECURITY;

-- 6. Políticas RLS para 'meals'
CREATE POLICY "meals_select_own" 
    ON public.meals FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "meals_insert_own" 
    ON public.meals FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "meals_update_own" 
    ON public.meals FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "meals_delete_own" 
    ON public.meals FOR DELETE 
    USING (auth.uid() = user_id);

-- 7. Políticas RLS para 'meal_items' (Verificando propiedad a través de meals)
CREATE POLICY "meal_items_select_own" 
    ON public.meal_items FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM public.meals 
            WHERE meals.id = meal_items.meal_id 
              AND meals.user_id = auth.uid()
        )
    );

CREATE POLICY "meal_items_insert_own" 
    ON public.meal_items FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.meals 
            WHERE meals.id = meal_items.meal_id 
              AND meals.user_id = auth.uid()
        )
    );

CREATE POLICY "meal_items_update_own" 
    ON public.meal_items FOR UPDATE 
    USING (
        EXISTS (
            SELECT 1 FROM public.meals 
            WHERE meals.id = meal_items.meal_id 
              AND meals.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.meals 
            WHERE meals.id = meal_items.meal_id 
              AND meals.user_id = auth.uid()
        )
    );

CREATE POLICY "meal_items_delete_own" 
    ON public.meal_items FOR DELETE 
    USING (
        EXISTS (
            SELECT 1 FROM public.meals 
            WHERE meals.id = meal_items.meal_id 
              AND meals.user_id = auth.uid()
        )
    );
