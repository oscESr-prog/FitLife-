import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
  PanResponder,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useThemeColors, Spacing } from '../../constants/theme';
import { useThemeStore } from '../../stores/useThemeStore';
import {
  usePequenoFitStore,
  ChatMessage,
} from '../../stores/usePequenoFitStore';
import { getAssistantName } from '../../services/ai/guardrails';
import { profileService, UserProfileData } from '../../services/profile';
import { QuickPromptChips } from './QuickPromptChips';

const MALE_AVATAR = require('../../../assets/pequeno-fit-male.png');
const FEMALE_AVATAR = require('../../../assets/pequena-fit-female.png');

interface AssistantBottomSheetProps {
  profile?: UserProfileData | null;
}

/**
 * Renderiza texto con soporte básico para negritas (**texto**) en React Native.
 */
function renderFormattedText(
  text: string,
  textColor: string,
  boldColor: string
): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <Text key={index} style={{ fontWeight: '700', color: boldColor }}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    return (
      <Text key={index} style={{ color: textColor }}>
        {part}
      </Text>
    );
  });
}

export const AssistantBottomSheet: React.FC<AssistantBottomSheetProps> = ({
  profile,
}) => {
  const colors = useThemeColors();
  const themeMode = useThemeStore((state) => state.themeMode);

  const {
    isOpen,
    assistantGender,
    hasAcceptedDisclaimer,
    isTyping,
    availability,
    messages,
    initializeStore,
    closeAssistant,
    syncGenderFromProfile,
    toggleAssistantGender,
    acceptDisclaimer,
    sendMessage,
    rateMessage,
    reportMessage,
    clearChat,
  } = usePequenoFitStore();

  const [inputText, setInputText] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);
  const translateY = useRef(new Animated.Value(0)).current;

  const { data: fetchedProfile } = useQuery({
    queryKey: ['user_profile'],
    queryFn: () => profileService.getUserProfile(),
    staleTime: 60_000,
  });

  const effectiveProfile = profile ?? fetchedProfile ?? null;

  useEffect(() => {
    initializeStore();
  }, [initializeStore]);

  // Sincronizar género del asistente con el género del usuario en su perfil
  useEffect(() => {
    if (effectiveProfile?.gender) {
      syncGenderFromProfile(effectiveProfile.gender);
    }
  }, [effectiveProfile?.gender, syncGenderFromProfile]);

  // Auto-scroll al final cuando llegan mensajes nuevos
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [messages.length, isTyping, isOpen]);

  // Gesto de deslizar hacia abajo (Swipe-Down) estilo Google Assistant
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 6,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 90 || gestureState.vy > 0.8) {
          Animated.timing(translateY, {
            toValue: 500,
            duration: 180,
            useNativeDriver: true,
          }).start(() => {
            translateY.setValue(0);
            closeAssistant();
          });
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const handleSend = async (customPrompt?: string) => {
    const textToSend = customPrompt ?? inputText;
    if (!textToSend.trim() || isTyping) return;
    if (!customPrompt) {
      setInputText('');
    }
    await sendMessage(textToSend, effectiveProfile);
  };

  const assistantName = getAssistantName(assistantGender);
  const avatarSource = assistantGender === 'female' ? FEMALE_AVATAR : MALE_AVATAR;
  const statusColor = availability === 'online' ? '#30D158' : '#10B981';
  const statusLabel =
    availability === 'online'
      ? 'En línea • Gemini Flash IA'
      : 'Disponible • Coach FitLife+';

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={closeAssistant}
    >
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Fondo traslúcido: tocar fuera cierra la hoja */}
        <TouchableOpacity
          style={[
            styles.backdrop,
            {
              backgroundColor:
                themeMode === 'dark'
                  ? 'rgba(0, 0, 0, 0.72)'
                  : 'rgba(0, 0, 0, 0.45)',
            },
          ]}
          activeOpacity={1}
          onPress={closeAssistant}
        />

        {/* Hoja Deslizante Estilo Google Assistant */}
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Barra superior para deslizar (Drag Handle) */}
          <View {...panResponder.panHandlers} style={styles.dragHandleArea}>
            <View
              style={[
                styles.dragPill,
                { backgroundColor: colors.textMuted },
              ]}
            />
          </View>

          {/* Cabecera del Asistente */}
          <View
            style={[
              styles.header,
              { borderBottomColor: colors.border },
            ]}
          >
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerAvatarWrap,
                  { borderColor: colors.primary },
                ]}
              >
                <Image
                  source={avatarSource}
                  style={styles.headerAvatar}
                  resizeMode="cover"
                />
                <View
                  style={[
                    styles.headerStatusDot,
                    {
                      backgroundColor: statusColor,
                      borderColor: colors.surface,
                    },
                  ]}
                />
              </View>

              <View style={styles.headerTitles}>
                <View style={styles.nameRow}>
                  <Text style={[styles.assistantName, { color: colors.textPrimary }]}>
                    {assistantName}
                  </Text>
                  <View
                    style={[
                      styles.aiBadge,
                      { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text style={[styles.aiBadgeText, { color: colors.textInverse }]}>
                      FIT IA
                    </Text>
                  </View>
                </View>
                <Text style={[styles.statusSubtitle, { color: colors.textSecondary }]}>
                  {statusLabel}
                </Text>
              </View>
            </View>

            {/* Controles derechos: Alternar género, Limpiar y Cerrar */}
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={toggleAssistantGender}
                style={[
                  styles.actionChip,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
                accessibilityLabel="Cambiar género del coach"
              >
                <Text style={[styles.actionChipText, { color: colors.textPrimary }]}>
                  {assistantGender === 'female' ? '♀/♂' : '♂/♀'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={clearChat}
                style={[
                  styles.actionChip,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
                accessibilityLabel="Reiniciar conversación"
              >
                <Text style={[styles.actionChipText, { color: colors.textSecondary }]}>
                  Limpiar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={closeAssistant}
                style={[
                  styles.closeButton,
                  { backgroundColor: colors.surfaceSecondary },
                ]}
                accessibilityLabel="Cerrar asistente"
              >
                <Text style={[styles.closeButtonText, { color: colors.textPrimary }]}>
                  ✕
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Tarjeta de Consentimiento Legal en primer uso */}
          {!hasAcceptedDisclaimer && (
            <View
              style={[
                styles.disclaimerCard,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.disclaimerTitle, { color: colors.textPrimary }]}>
                🛡️ Aviso de Uso y Bienestar
              </Text>
              <Text style={[styles.disclaimerBody, { color: colors.textSecondary }]}>
                {assistantName} es una herramienta educativa impulsada por IA enfocada exclusivamente en nutrición y ejercicio. Sus respuestas son orientativas y no sustituyen el diagnóstico ni supervisión de un médico o nutriólogo clínico.
              </Text>
              <TouchableOpacity
                style={[
                  styles.disclaimerAcceptBtn,
                  { backgroundColor: colors.primary },
                ]}
                onPress={acceptDisclaimer}
              >
                <Text
                  style={[
                    styles.disclaimerAcceptText,
                    { color: colors.textInverse },
                  ]}
                >
                  Entendido y Aceptar
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Lista de Mensajes del Chat */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesList}
            contentContainerStyle={styles.messagesContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {messages.map((msg: ChatMessage) => {
              const isUser = msg.sender === 'user';
              const isGuardrailTriggered =
                msg.category && msg.category !== 'valid';

              return (
                <View
                  key={msg.id}
                  style={[
                    styles.messageRow,
                    isUser ? styles.messageRowUser : styles.messageRowAssistant,
                  ]}
                >
                  {!isUser && (
                    <Image
                      source={avatarSource}
                      style={styles.bubbleAvatar}
                      resizeMode="cover"
                    />
                  )}

                  <View
                    style={[
                      styles.messageBubble,
                      isUser
                        ? {
                            backgroundColor: colors.primary,
                            borderBottomRightRadius: 4,
                          }
                        : {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: isGuardrailTriggered
                              ? colors.warning
                              : colors.border,
                            borderWidth: 1,
                            borderBottomLeftRadius: 4,
                          },
                    ]}
                  >
                    {isGuardrailTriggered && (
                      <View
                        style={[
                          styles.guardrailTag,
                          { backgroundColor: 'rgba(245, 186, 19, 0.15)' },
                        ]}
                      >
                        <Text style={[styles.guardrailTagText, { color: colors.warning }]}>
                          🛡️ Filtro de Seguridad FitLife+ Activo
                        </Text>
                      </View>
                    )}

                    <Text style={styles.messageText}>
                      {renderFormattedText(
                        msg.text,
                        isUser ? colors.textInverse : colors.textPrimary,
                        isUser ? colors.textInverse : colors.primary
                      )}
                    </Text>

                    {msg.warningBanner && (
                      <View
                        style={[
                          styles.warningBannerBox,
                          {
                            backgroundColor: 'rgba(245, 186, 19, 0.12)',
                            borderColor: colors.warning,
                          },
                        ]}
                      >
                        <Text style={[styles.warningBannerText, { color: colors.textSecondary }]}>
                          {msg.warningBanner}
                        </Text>
                      </View>
                    )}

                    {/* Controles de Feedback y Reporte en respuestas del asistente */}
                    {!isUser && (
                      <View style={styles.bubbleFooter}>
                        <Text style={[styles.timestampText, { color: colors.textMuted }]}>
                          {msg.timestamp}
                        </Text>

                        <View style={styles.feedbackButtons}>
                          <TouchableOpacity
                            onPress={() => rateMessage(msg.id, 'up')}
                            style={[
                              styles.feedbackBtn,
                              msg.feedback === 'up' && {
                                backgroundColor: colors.surfaceSecondary,
                              },
                            ]}
                          >
                            <Text style={styles.feedbackIcon}>👍</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => rateMessage(msg.id, 'down')}
                            style={[
                              styles.feedbackBtn,
                              msg.feedback === 'down' && {
                                backgroundColor: colors.surfaceSecondary,
                              },
                            ]}
                          >
                            <Text style={styles.feedbackIcon}>👎</Text>
                          </TouchableOpacity>

                          {!msg.reported && (
                            <TouchableOpacity
                              onPress={() => reportMessage(msg.id)}
                              style={styles.reportBtn}
                            >
                              <Text style={[styles.reportText, { color: colors.textMuted }]}>
                                Reportar
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}

            {isTyping && (
              <View style={[styles.messageRow, styles.messageRowAssistant]}>
                <Image
                  source={avatarSource}
                  style={styles.bubbleAvatar}
                  resizeMode="cover"
                />
                <View
                  style={[
                    styles.typingBubble,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.typingText, { color: colors.textSecondary }]}>
                    {assistantName} está analizando...
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Píldoras de Sugerencias Rápidas estilo Google Assistant */}
          <QuickPromptChips
            onSelectPrompt={(prompt) => handleSend(prompt)}
            disabled={isTyping}
          />

          {/* Barra de Entrada de Texto (Input Pill) */}
          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.inputPill,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.border,
                },
              ]}
            >
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                placeholder={`Pregúntale a ${assistantName} sobre nutrición o entreno...`}
                placeholderTextColor={colors.textMuted}
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={() => handleSend()}
                returnKeyType="send"
                maxLength={350}
              />

              <TouchableOpacity
                onPress={() => handleSend()}
                disabled={!inputText.trim() || isTyping}
                style={[
                  styles.sendButton,
                  {
                    backgroundColor:
                      inputText.trim() && !isTyping
                        ? colors.primary
                        : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sendButtonIcon,
                    {
                      color:
                        inputText.trim() && !isTyping
                          ? colors.textInverse
                          : colors.textMuted,
                    },
                  ]}
                >
                  ↑
                </Text>
              </TouchableOpacity>
            </View>

            {/* Pie Legal Permanente */}
            <Text style={[styles.legalFooterText, { color: colors.textMuted }]}>
              Orientación educativa IA • Escucha a tu cuerpo y consulta siempre a un profesional de la salud.
            </Text>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheetContainer: {
    height: '82%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  dragHandleArea: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  dragPill: {
    width: 42,
    height: 4.5,
    borderRadius: 3,
    opacity: 0.45,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerAvatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    position: 'relative',
  },
  headerAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  headerStatusDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  headerTitles: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  assistantName: {
    fontSize: 16,
    fontWeight: '800',
  },
  aiBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  aiBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  statusSubtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  disclaimerCard: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  disclaimerTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  disclaimerBody: {
    fontSize: 11.5,
    lineHeight: 16,
    marginBottom: 8,
  },
  disclaimerAcceptBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
  },
  disclaimerAcceptText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: Spacing.md,
    gap: 14,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowAssistant: {
    justifyContent: 'flex-start',
  },
  bubbleAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginBottom: 2,
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
  },
  guardrailTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  guardrailTagText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  warningBannerBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  warningBannerText: {
    fontSize: 11,
    lineHeight: 15,
  },
  bubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 4,
  },
  timestampText: {
    fontSize: 10,
  },
  feedbackButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedbackBtn: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
  },
  feedbackIcon: {
    fontSize: 11,
  },
  reportBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  reportText: {
    fontSize: 10,
    textDecorationLine: 'underline',
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
  },
  typingText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  inputContainer: {
    paddingHorizontal: Spacing.md,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 22 : 12,
    borderTopWidth: 1,
  },
  inputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 26,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 4,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  sendButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  sendButtonIcon: {
    fontSize: 17,
    fontWeight: '800',
  },
  legalFooterText: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 6,
  },
});
