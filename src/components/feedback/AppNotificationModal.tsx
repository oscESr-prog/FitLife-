import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { useNotificationStore, NotificationType } from '../../stores/useNotificationStore';
import { useThemeColors } from '../../constants/theme';
import { Icon } from '../ui/Icon';

export const AppNotificationModal: React.FC = () => {
  const colors = useThemeColors();
  const { visible, title, message, type, buttons, autoDismissMs, hide } =
    useNotificationStore();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();

      if (autoDismissMs) {
        const timer = setTimeout(() => {
          handleClose();
        }, autoDismissMs);
        return () => clearTimeout(timer);
      }
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.9);
    }
  }, [visible, autoDismissMs]);

  const handleClose = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      hide();
      if (callback) callback();
    });
  };

  if (!visible) return null;

  // Colores e iconos según tipo
  const getTypeConfig = (t: NotificationType) => {
    switch (t) {
      case 'success':
        return {
          icon: 'check' as const,
          color: colors.success,
          badgeBg: 'rgba(52, 199, 89, 0.15)',
        };
      case 'error':
        return {
          icon: 'alert' as const,
          color: colors.danger,
          badgeBg: 'rgba(255, 69, 58, 0.15)',
        };
      case 'warning':
        return {
          icon: 'bolt' as const,
          color: colors.warning,
          badgeBg: 'rgba(255, 214, 10, 0.15)',
        };
      case 'info':
      default:
        return {
          icon: 'activity' as const,
          color: colors.primary,
          badgeBg: 'rgba(0, 122, 255, 0.15)',
        };
    }
  };

  const config = getTypeConfig(type);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={() => handleClose()}>
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Botón rápido de cierre en la esquina */}
          <TouchableOpacity
            style={styles.closeCornerBtn}
            onPress={() => handleClose()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={[styles.closeCornerText, { color: colors.textMuted }]}>✕</Text>
          </TouchableOpacity>

          {/* Icono de estado */}
          <View style={[styles.iconBox, { backgroundColor: config.badgeBg }]}>
            <Icon name={config.icon} size={28} color={config.color} />
          </View>

          {/* Título */}
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>

          {/* Mensaje */}
          {Boolean(message) && (
            <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
          )}

          {/* Botones de acción */}
          {buttons && buttons.length > 0 ? (
            <View style={styles.buttonRow}>
              {buttons.map((btn, idx) => {
                const isCancel = btn.style === 'cancel';
                const isDestructive = btn.style === 'destructive';

                return (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.actionBtn,
                      isCancel && {
                        backgroundColor: colors.surfaceSecondary,
                        borderWidth: 1,
                        borderColor: colors.border,
                      },
                      isDestructive && { backgroundColor: colors.danger },
                      !isCancel && !isDestructive && { backgroundColor: colors.primary },
                    ]}
                    onPress={() => handleClose(btn.onPress)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        isCancel && { color: colors.textPrimary },
                        isDestructive && { color: '#FFFFFF' },
                        !isCancel && !isDestructive && { color: colors.textInverse },
                      ]}
                    >
                      {btn.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.toastCloseBtn, { backgroundColor: colors.surfaceSecondary }]}
              onPress={() => handleClose()}
              activeOpacity={0.8}
            >
              <Text style={[styles.toastCloseText, { color: colors.textSecondary }]}>Cerrar</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 22,
    borderWidth: 1,
    alignItems: 'center',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 18,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  closeCornerBtn: {
    position: 'absolute',
    top: 14,
    right: 16,
    zIndex: 10,
    padding: 6,
  },
  closeCornerText: {
    fontSize: 16,
    fontWeight: '700',
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  toastCloseBtn: {
    paddingVertical: 9,
    paddingHorizontal: 24,
    borderRadius: 20,
    marginTop: 6,
  },
  toastCloseText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
