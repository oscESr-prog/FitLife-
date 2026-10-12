-- ==============================================================================
-- FIX DEFINITIVO DE POLÍTICAS ROW LEVEL SECURITY (RLS) PARA MEALS Y MEAL_ITEMS
-- ==============================================================================
-- Copia y pega este script en el SQL Editor de tu Dashboard de Supabase y haz clic en RUN.

-- 1. Asegurar que user_id en la tabla meals tenga por defecto auth.uid()
ALTER TABLE public.meals 
    ALTER COLUMN user_id SET DEFAULT auth.uid();

-- 2. Asegurar que Row Level Security esté activo
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_items ENABLE ROW LEVEL SECURITY;

-- 3. Limpiar cualquier política previa en 'meals' para evitar conflictos
DROP POLICY IF EXISTS "meals_select_own" ON public.meals;
DROP POLICY IF EXISTS "meals_insert_own" ON public.meals;
DROP POLICY IF EXISTS "meals_update_own" ON public.meals;
DROP POLICY IF EXISTS "meals_delete_own" ON public.meals;
DROP POLICY IF EXISTS "meals_all_own" ON public.meals;
DROP POLICY IF EXISTS "meals_select_policy" ON public.meals;
DROP POLICY IF EXISTS "meals_insert_policy" ON public.meals;
DROP POLICY IF EXISTS "meals_update_policy" ON public.meals;
DROP POLICY IF EXISTS "meals_delete_policy" ON public.meals;
DROP POLICY IF EXISTS "Enable all for users based on user_id" ON public.meals;
DROP POLICY IF EXISTS "Users can insert their own meals" ON public.meals;
DROP POLICY IF EXISTS "Users can view their own meals" ON public.meals;
DROP POLICY IF EXISTS "Users can update their own meals" ON public.meals;
DROP POLICY IF EXISTS "Users can delete their own meals" ON public.meals;

-- 4. Crear política integral (FOR ALL) para 'meals'
-- Permite SELECT, INSERT, UPDATE y DELETE al usuario autenticado para sus comidas
CREATE POLICY "meals_all_own" 
    ON public.meals 
    FOR ALL 
    TO authenticated 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- 5. Limpiar cualquier política previa en 'meal_items'
DROP POLICY IF EXISTS "meal_items_select_own" ON public.meal_items;
DROP POLICY IF EXISTS "meal_items_insert_own" ON public.meal_items;
DROP POLICY IF EXISTS "meal_items_update_own" ON public.meal_items;
DROP POLICY IF EXISTS "meal_items_delete_own" ON public.meal_items;
DROP POLICY IF EXISTS "meal_items_all_own" ON public.meal_items;

-- 6. Crear política integral (FOR ALL) para 'meal_items'
-- Permite todas las operaciones si la comida padre (meals) pertenece al usuario autenticado
CREATE POLICY "meal_items_all_own" 
    ON public.meal_items 
    FOR ALL 
    TO authenticated 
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

-- 7. Verificar y otorgar permisos de ejecución sobre las tablas a roles autenticados
GRANT ALL ON TABLE public.meals TO authenticated;
GRANT ALL ON TABLE public.meal_items TO authenticated;
