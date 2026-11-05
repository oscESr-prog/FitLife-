-- ==============================================================================
-- FitLife+ — Añadir columnas biométricas y recargar esquema en Supabase
-- Ejecutar en: Supabase Dashboard → SQL Editor → Run
-- ==============================================================================

-- 1. Añadir columnas biométricas y de objetivos diarios a la tabla profiles si no existen
ALTER TABLE public.profiles 
    ADD COLUMN IF NOT EXISTS weight_kg NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS height_cm NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS age INTEGER,
    ADD COLUMN IF NOT EXISTS gender TEXT,
    ADD COLUMN IF NOT EXISTS activity_level TEXT,
    ADD COLUMN IF NOT EXISTS fitness_goal TEXT,
    ADD COLUMN IF NOT EXISTS daily_calorie_goal INTEGER,
    ADD COLUMN IF NOT EXISTS daily_protein_goal NUMERIC(6,1),
    ADD COLUMN IF NOT EXISTS daily_carbs_goal NUMERIC(6,1),
    ADD COLUMN IF NOT EXISTS daily_fats_goal NUMERIC(6,1);

-- 2. Recargar caché de esquema de PostgREST para que la API reconozca las nuevas columnas de inmediato
NOTIFY pgrst, 'reload schema';
