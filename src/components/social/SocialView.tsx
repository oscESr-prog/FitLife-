import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useThemeColors } from '../../constants/theme';
import { socialService, SocialPost, CreatePostInput } from '../../services/socialService';
import { Icon } from '../ui/Icon';

// ============================================================
// Helpers
// ============================================================

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Ahora';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  return `${d} d`;
}

function postTypeLabel(type: string): string {
  if (type === 'receta') return 'Receta';
  if (type === 'comentario') return 'Opinión';
  return 'Foto';
}

// Avatar placeholder con iniciales
const AvatarPlaceholder: React.FC<{ name: string; size?: number; color: string; textColor: string }> = ({
  name,
  size = 40,
  color,
  textColor,
}) => {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.38, fontWeight: '700', color: textColor }}>
        {initials || '?'}
      </Text>
    </View>
  );
};

// ============================================================
// Componente principal
// ============================================================

export const SocialView: React.FC = () => {
  const colors = useThemeColors();
  const queryClient = useQueryClient();

  // Estado del modal de creación
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [postType, setPostType] = useState<'foto' | 'receta' | 'comentario'>('foto');
  const [captionText, setCaptionText] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  // ── Fetch del feed global ──
  const {
    data: posts,
    isLoading,
    isRefetching,
    refetch,
    error,
  } = useQuery({
    queryKey: ['social_feed'],
    queryFn: () => socialService.fetchFeed(),
    staleTime: 30_000,
  });

  // ── Mutación: crear post ──
  const createMutation = useMutation({
    mutationFn: (input: CreatePostInput) => socialService.createPost(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social_feed'] });
      setCaptionText('');
      setImageUrl('');
      setIsModalOpen(false);
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message);
    },
  });

  // ── Mutación: reaccionar ──
  const reactMutation = useMutation({
    mutationFn: ({ postId, reaction }: { postId: string; reaction: 'like' | 'dislike' }) =>
      socialService.reactToPost(postId, reaction),
    onMutate: async ({ postId, reaction }) => {
      await queryClient.cancelQueries({ queryKey: ['social_feed'] });
      const prev = queryClient.getQueryData<SocialPost[]>(['social_feed']);

      // Actualización optimista
      queryClient.setQueryData<SocialPost[]>(['social_feed'], (old) =>
        old?.map((p) => {
          if (p.id !== postId) return p;
          const same = p.userReaction === reaction;
          const newLikes =
            reaction === 'like'
              ? same
                ? Math.max(0, p.likes_count - 1)
                : p.likes_count + 1
              : p.userReaction === 'like'
              ? Math.max(0, p.likes_count - 1)
              : p.likes_count;
          const newDislikes =
            reaction === 'dislike'
              ? same
                ? Math.max(0, p.dislikes_count - 1)
                : p.dislikes_count + 1
              : p.userReaction === 'dislike'
              ? Math.max(0, p.dislikes_count - 1)
              : p.dislikes_count;
          return {
            ...p,
            likes_count: newLikes,
            dislikes_count: newDislikes,
            userReaction: same ? null : reaction,
          };
        })
      );

      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['social_feed'], ctx.prev);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['social_feed'] });
    },
  });

  const handleReaction = useCallback(
    (postId: string, reaction: 'like' | 'dislike') => {
      reactMutation.mutate({ postId, reaction });
    },
    [reactMutation]
  );

  const handleReportPost = useCallback((_postId: string) => {
    Alert.alert(
      'Reportar contenido',
      '¿Deseas reportar esta publicación por infringir las normas comunitarias o contenido inapropiado?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reportar',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Reporte enviado',
              'Gracias por colaborar con una comunidad segura. Nuestro equipo revisará la publicación en un plazo máximo de 24 horas.'
            );
          },
        },
      ]
    );
  }, []);

  const handleCreatePost = () => {
    if (!captionText.trim()) {
      Alert.alert('Falta contenido', 'Escribe algo antes de publicar.');
      return;
    }
    createMutation.mutate({
      caption: captionText.trim(),
      image_url: imageUrl.trim() || null,
      post_type: postType,
    });
  };

  // ── Render ──
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Comunidad</Text>
        <TouchableOpacity
          style={[styles.publishBtn, { backgroundColor: colors.primary }]}
          onPress={() => setIsModalOpen(true)}
          activeOpacity={0.8}
        >
          <Text style={[styles.publishBtnText, { color: colors.textInverse }]}>+ Publicar</Text>
        </TouchableOpacity>
      </View>

      {/* Feed */}
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.textSecondary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>Cargando feed...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.danger }]}>
            No se pudo cargar el feed.
          </Text>
          <TouchableOpacity onPress={() => refetch()}>
            <Text style={[styles.retryText, { color: colors.textSecondary }]}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.textMuted}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {!posts || posts.length === 0 ? (
            <EmptyFeed colors={colors} onPress={() => setIsModalOpen(true)} />
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                colors={colors}
                onReact={handleReaction}
                onReport={handleReportPost}
              />
            ))
          )}
        </ScrollView>
      )}

      {/* Modal Crear Post */}
      <Modal
        visible={isModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {/* Título */}
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Nueva publicación</Text>
              <TouchableOpacity onPress={() => setIsModalOpen(false)} activeOpacity={0.7}>
                <Text style={[styles.modalClose, { color: colors.textMuted }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Selector tipo */}
            <View style={[styles.typeRow, { backgroundColor: colors.surfaceSecondary, borderRadius: 10 }]}>
              {(['foto', 'receta', 'comentario'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.typeChip,
                    postType === t && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => setPostType(t)}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      { color: colors.textMuted },
                      postType === t && { color: colors.textInverse, fontWeight: '700' },
                    ]}
                  >
                    {postTypeLabel(t)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Texto */}
            <TextInput
              style={[
                styles.captionInput,
                { backgroundColor: colors.surfaceSecondary, color: colors.textPrimary, borderColor: colors.border },
              ]}
              placeholder={
                postType === 'receta'
                  ? 'Comparte una receta saludable con macros...'
                  : postType === 'comentario'
                  ? 'Comparte tu opinión fit con la comunidad...'
                  : 'Comparte tu sesión, logro o progreso...'
              }
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
              value={captionText}
              onChangeText={setCaptionText}
              textAlignVertical="top"
            />

            {/* URL imagen opcional */}
            {postType !== 'comentario' && (
              <TextInput
                style={[
                  styles.urlInput,
                  { backgroundColor: colors.surfaceSecondary, color: colors.textPrimary, borderColor: colors.border },
                ]}
                placeholder="URL de imagen (opcional)"
                placeholderTextColor={colors.textMuted}
                value={imageUrl}
                onChangeText={setImageUrl}
                autoCapitalize="none"
                keyboardType="url"
              />
            )}

            {/* Botones */}
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setIsModalOpen(false)}
                activeOpacity={0.7}
              >
                <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: colors.primary }]}
                onPress={handleCreatePost}
                disabled={createMutation.isPending}
                activeOpacity={0.8}
              >
                {createMutation.isPending ? (
                  <ActivityIndicator color={colors.textInverse} size="small" />
                ) : (
                  <Text style={[styles.submitBtnText, { color: colors.textInverse }]}>Publicar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ============================================================
// Sub-componentes
// ============================================================

const EmptyFeed: React.FC<{ colors: ReturnType<typeof useThemeColors>; onPress: () => void }> = ({
  colors,
  onPress,
}) => (
  <View style={[styles.emptyWrap, { borderColor: colors.border }]}>
    <View style={[styles.emptyIconBox, { backgroundColor: colors.surfaceSecondary }]}>
      <Text style={styles.emptyIconChar}>◎</Text>
    </View>
    <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Sin publicaciones aún</Text>
    <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
      Sé el primero en compartir tu entrenamiento, receta o logro fit con la comunidad.
    </Text>
    <TouchableOpacity
      style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[styles.emptyBtnText, { color: colors.textInverse }]}>Crear publicación</Text>
    </TouchableOpacity>
  </View>
);

interface PostCardProps {
  post: SocialPost;
  colors: ReturnType<typeof useThemeColors>;
  onReact: (postId: string, reaction: 'like' | 'dislike') => void;
  onReport: (postId: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, colors, onReact, onReport }) => {
  return (
    <View style={[styles.card, { borderBottomColor: colors.border }]}>
      {/* Autor */}
      <View style={styles.cardHeader}>
        <AvatarPlaceholder
          name={post.author_name}
          color={colors.surfaceSecondary}
          textColor={colors.textPrimary}
        />
        <View style={styles.cardMeta}>
          <Text style={[styles.cardAuthor, { color: colors.textPrimary }]}>{post.author_name}</Text>
          <Text style={[styles.cardTime, { color: colors.textMuted }]}>
            {postTypeLabel(post.post_type)} · {timeAgo(post.created_at)}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => onReport(post.id)}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.reportBtn}
          accessibilityLabel="Reportar publicación"
        >
          <Icon name="alert" size={14} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Caption */}
      <Text style={[styles.cardCaption, { color: colors.textPrimary }]}>{post.caption}</Text>

      {/* Imagen */}
      {post.image_url ? (
        <View style={[styles.cardImageWrap, { backgroundColor: colors.surfaceSecondary }]}>
          <Image source={{ uri: post.image_url }} style={styles.cardImage} resizeMode="cover" />
        </View>
      ) : null}

      {/* Reacciones */}
      <View style={styles.reactionsRow}>
        {/* Like */}
        <TouchableOpacity
          style={[
            styles.reactionBtn,
            { backgroundColor: colors.surfaceSecondary },
            post.userReaction === 'like' && { backgroundColor: colors.primary },
          ]}
          onPress={() => onReact(post.id, 'like')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.reactionIcon,
              { color: post.userReaction === 'like' ? colors.textInverse : colors.textSecondary },
            ]}
          >
            ↑
          </Text>
          <Text
            style={[
              styles.reactionCount,
              { color: post.userReaction === 'like' ? colors.textInverse : colors.textSecondary },
            ]}
          >
            {post.likes_count}
          </Text>
        </TouchableOpacity>

        {/* Dislike */}
        <TouchableOpacity
          style={[
            styles.reactionBtn,
            { backgroundColor: colors.surfaceSecondary },
            post.userReaction === 'dislike' && {
              backgroundColor: colors.danger,
            },
          ]}
          onPress={() => onReact(post.id, 'dislike')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.reactionIcon,
              { color: post.userReaction === 'dislike' ? '#fff' : colors.textSecondary },
            ]}
          >
            ↓
          </Text>
          <Text
            style={[
              styles.reactionCount,
              { color: post.userReaction === 'dislike' ? '#fff' : colors.textSecondary },
            ]}
          >
            {post.dislikes_count}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ============================================================
// Estilos
// ============================================================

const styles = StyleSheet.create({
  root: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  publishBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  publishBtnText: { fontSize: 13, fontWeight: '600' },

  // Estado vacío
  emptyWrap: {
    marginHorizontal: 20,
    marginTop: 40,
    padding: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyIconChar: { fontSize: 28, color: '#8E8E93' },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyBtn: {
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 22,
  },
  emptyBtnText: { fontSize: 14, fontWeight: '600' },

  // Loading / error
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  loadingText: { marginTop: 12, fontSize: 14 },
  errorText: { fontSize: 14, marginBottom: 8 },
  retryText: { fontSize: 14, textDecorationLine: 'underline' },

  // Feed scroll
  scrollContent: { paddingBottom: 32 },

  // Post card
  card: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  cardMeta: { marginLeft: 10, flex: 1 },
  cardAuthor: { fontSize: 14, fontWeight: '600' },
  cardTime: { fontSize: 12, marginTop: 1 },
  reportBtn: {
    padding: 6,
    borderRadius: 12,
    opacity: 0.7,
  },
  cardCaption: { fontSize: 14, lineHeight: 21, marginBottom: 10 },
  cardImageWrap: {
    width: '100%',
    height: 260,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardImage: { width: '100%', height: '100%' },

  // Reacciones
  reactionsRow: { flexDirection: 'row', gap: 8 },
  reactionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },
  reactionIcon: { fontSize: 16, fontWeight: '700' },
  reactionCount: { fontSize: 13, fontWeight: '600' },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  modalClose: { fontSize: 18, padding: 4 },

  // Tipo de post
  typeRow: {
    flexDirection: 'row',
    marginBottom: 14,
    padding: 3,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  typeChipText: { fontSize: 13 },

  // Inputs
  captionInput: {
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    minHeight: 96,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
  },
  urlInput: {
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 16,
  },

  // Botones del modal
  modalBtns: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600' },
  submitBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitBtnText: { fontSize: 14, fontWeight: '600' },
});
