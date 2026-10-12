-- ============================================================
-- FitLife+ — Tabla de Rutinas de Ejercicio Persistentes
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- ============================================================

-- Tabla de rutinas guardadas por usuario
CREATE TABLE IF NOT EXISTS public.workout_routines (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  description  TEXT,
  exercises    JSONB NOT NULL DEFAULT '[]',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índice para consultas por usuario
CREATE INDEX IF NOT EXISTS idx_workout_routines_user_id ON public.workout_routines(user_id);

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_workout_routines_updated_at ON public.workout_routines;
CREATE TRIGGER trg_workout_routines_updated_at
  BEFORE UPDATE ON public.workout_routines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Row Level Security
ALTER TABLE public.workout_routines ENABLE ROW LEVEL SECURITY;

-- Cada usuario solo ve sus propias rutinas
DROP POLICY IF EXISTS "workout_routines_select_own" ON public.workout_routines;
CREATE POLICY "workout_routines_select_own"
  ON public.workout_routines FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "workout_routines_insert_own" ON public.workout_routines;
CREATE POLICY "workout_routines_insert_own"
  ON public.workout_routines FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "workout_routines_update_own" ON public.workout_routines;
CREATE POLICY "workout_routines_update_own"
  ON public.workout_routines FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "workout_routines_delete_own" ON public.workout_routines;
CREATE POLICY "workout_routines_delete_own"
  ON public.workout_routines FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================
-- FIN DEL SCRIPT
-- ============================================================
