-- ============================================================
-- FitLife+ — Tablas de Red Social Global
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. Tabla de publicaciones (global, cualquier usuario puede leer)
CREATE TABLE IF NOT EXISTS public.social_posts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  caption     TEXT NOT NULL,
  image_url   TEXT,
  post_type   TEXT NOT NULL DEFAULT 'foto'
                CHECK (post_type IN ('foto', 'receta', 'comentario')),
  likes_count    INTEGER NOT NULL DEFAULT 0,
  dislikes_count INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabla de reacciones (1 reacción por usuario por post)
CREATE TABLE IF NOT EXISTS public.social_reactions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id       UUID NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'dislike')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, user_id)
);

-- 3. Activar Row Level Security
ALTER TABLE public.social_posts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_reactions ENABLE ROW LEVEL SECURITY;

-- 4. Políticas de social_posts
--    Todos pueden leer (usuarios anónimos y autenticados)
DROP POLICY IF EXISTS "social_posts_select_all" ON public.social_posts;
CREATE POLICY "social_posts_select_all"
  ON public.social_posts FOR SELECT
  TO public USING (true);

--    Solo el dueño puede insertar
DROP POLICY IF EXISTS "social_posts_insert_own" ON public.social_posts;
CREATE POLICY "social_posts_insert_own"
  ON public.social_posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

--    Solo el dueño puede borrar su post
DROP POLICY IF EXISTS "social_posts_delete_own" ON public.social_posts;
CREATE POLICY "social_posts_delete_own"
  ON public.social_posts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 5. Políticas de social_reactions
--    Todos pueden leer reacciones
DROP POLICY IF EXISTS "social_reactions_select_all" ON public.social_reactions;
CREATE POLICY "social_reactions_select_all"
  ON public.social_reactions FOR SELECT
  TO public USING (true);

--    Usuario autenticado puede insertar su reacción
DROP POLICY IF EXISTS "social_reactions_insert_own" ON public.social_reactions;
CREATE POLICY "social_reactions_insert_own"
  ON public.social_reactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

--    Usuario puede actualizar su propia reacción (cambiar de like a dislike)
DROP POLICY IF EXISTS "social_reactions_update_own" ON public.social_reactions;
CREATE POLICY "social_reactions_update_own"
  ON public.social_reactions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

--    Usuario puede borrar su reacción
DROP POLICY IF EXISTS "social_reactions_delete_own" ON public.social_reactions;
CREATE POLICY "social_reactions_delete_own"
  ON public.social_reactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 6. Función para manejar reacciones atómicamente
--    Llama a esta función desde el cliente en vez de hacer múltiples queries.
CREATE OR REPLACE FUNCTION public.upsert_reaction(
  p_post_id     UUID,
  p_user_id     UUID,
  p_reaction    TEXT  -- 'like' | 'dislike'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old TEXT;
BEGIN
  -- Obtener la reacción actual del usuario en este post
  SELECT reaction_type INTO v_old
  FROM public.social_reactions
  WHERE post_id = p_post_id AND user_id = p_user_id;

  IF v_old IS NOT NULL THEN
    IF v_old = p_reaction THEN
      -- El usuario hace clic en la misma reacción → quitar reacción (toggle off)
      DELETE FROM public.social_reactions
      WHERE post_id = p_post_id AND user_id = p_user_id;

      IF p_reaction = 'like' THEN
        UPDATE public.social_posts
          SET likes_count = GREATEST(0, likes_count - 1)
          WHERE id = p_post_id;
      ELSE
        UPDATE public.social_posts
          SET dislikes_count = GREATEST(0, dislikes_count - 1)
          WHERE id = p_post_id;
      END IF;

    ELSE
      -- El usuario cambia de reacción
      UPDATE public.social_reactions
        SET reaction_type = p_reaction
        WHERE post_id = p_post_id AND user_id = p_user_id;

      IF p_reaction = 'like' THEN
        UPDATE public.social_posts
          SET likes_count    = likes_count + 1,
              dislikes_count = GREATEST(0, dislikes_count - 1)
          WHERE id = p_post_id;
      ELSE
        UPDATE public.social_posts
          SET dislikes_count = dislikes_count + 1,
              likes_count    = GREATEST(0, likes_count - 1)
          WHERE id = p_post_id;
      END IF;
    END IF;

  ELSE
    -- Primera reacción del usuario en este post
    INSERT INTO public.social_reactions (post_id, user_id, reaction_type)
      VALUES (p_post_id, p_user_id, p_reaction);

    IF p_reaction = 'like' THEN
      UPDATE public.social_posts SET likes_count = likes_count + 1 WHERE id = p_post_id;
    ELSE
      UPDATE public.social_posts SET dislikes_count = dislikes_count + 1 WHERE id = p_post_id;
    END IF;
  END IF;
END;
$$;

-- Dar permisos de ejecución a usuarios autenticados
GRANT EXECUTE ON FUNCTION public.upsert_reaction(UUID, UUID, TEXT) TO authenticated;

-- ============================================================
-- FIN DEL SCRIPT — Copiar y pegar en Supabase SQL Editor
-- ============================================================
