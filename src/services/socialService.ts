import { supabase } from '../api/supabase/client';

// ============================================================
// Tipos
// ============================================================

export interface SocialPost {
  id: string;
  user_id: string;
  author_name: string;
  caption: string;
  image_url: string | null;
  post_type: 'foto' | 'receta' | 'comentario';
  likes_count: number;
  dislikes_count: number;
  created_at: string;
  // Enriquecidos en el cliente
  userReaction?: 'like' | 'dislike' | null;
}

export interface CreatePostInput {
  caption: string;
  image_url?: string | null;
  post_type: 'foto' | 'receta' | 'comentario';
}

// ============================================================
// Servicio
// ============================================================

export const socialService = {
  /**
   * Trae todos los posts globales (más recientes primero).
   * Incluye la reacción del usuario actual si está autenticado.
   */
  async fetchFeed(): Promise<SocialPost[]> {
    // 1. Obtener usuario actual (puede ser null si no está logueado)
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // 2. Traer posts
    const { data: posts, error } = await supabase
      .from('social_posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    if (!posts) return [];

    // 3. Si hay usuario, traer sus reacciones y cruzarlas con los posts
    if (user) {
      const postIds = posts.map((p) => p.id);
      if (postIds.length > 0) {
        const { data: reactions } = await supabase
          .from('social_reactions')
          .select('post_id, reaction_type')
          .eq('user_id', user.id)
          .in('post_id', postIds);

        const reactionMap: Record<string, 'like' | 'dislike'> = {};
        reactions?.forEach((r) => {
          reactionMap[r.post_id] = r.reaction_type as 'like' | 'dislike';
        });

        return posts.map((p) => ({
          ...p,
          userReaction: reactionMap[p.id] ?? null,
        }));
      }
    }

    return posts.map((p) => ({ ...p, userReaction: null }));
  },

  /**
   * Crea un nuevo post para el usuario autenticado.
   */
  async createPost(input: CreatePostInput): Promise<SocialPost> {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) throw new Error('Usuario no autenticado.');

    // Obtener nombre del perfil
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle();

    const authorName =
      profile?.full_name || user.email?.split('@')[0] || 'Usuario FitLife+';

    const { data, error } = await supabase
      .from('social_posts')
      .insert({
        user_id: user.id,
        author_name: authorName,
        caption: input.caption,
        image_url: input.image_url ?? null,
        post_type: input.post_type,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return { ...data, userReaction: 'like' };
  },

  /**
   * Reacciona (like/dislike) a un post. Llama la función RPC upsert_reaction.
   * Retorna el post actualizado con los nuevos contadores.
   */
  async reactToPost(
    postId: string,
    reaction: 'like' | 'dislike'
  ): Promise<{ likes_count: number; dislikes_count: number; userReaction: 'like' | 'dislike' | null }> {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) throw new Error('Usuario no autenticado.');

    const { error } = await supabase.rpc('upsert_reaction', {
      p_post_id: postId,
      p_user_id: user.id,
      p_reaction: reaction,
    });

    if (error) throw new Error(error.message);

    // Leer los contadores actualizados
    const { data: post, error: fetchError } = await supabase
      .from('social_posts')
      .select('likes_count, dislikes_count')
      .eq('id', postId)
      .single();

    if (fetchError || !post) throw new Error('No se pudo obtener el post actualizado.');

    // Verificar la reacción actual del usuario
    const { data: myReaction } = await supabase
      .from('social_reactions')
      .select('reaction_type')
      .eq('post_id', postId)
      .eq('user_id', user.id)
      .maybeSingle();

    return {
      likes_count: post.likes_count,
      dislikes_count: post.dislikes_count,
      userReaction: (myReaction?.reaction_type as 'like' | 'dislike' | null) ?? null,
    };
  },

  /**
   * Borra un post del usuario autenticado.
   */
  async deletePost(postId: string): Promise<void> {
    const { error } = await supabase
      .from('social_posts')
      .delete()
      .eq('id', postId);

    if (error) throw new Error(error.message);
  },
};
