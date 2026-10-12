import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../../types/navigation';
import { Colors, Spacing, Typography, useThemeColors } from '../../../constants/theme';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { ErrorBanner } from '../../../components/feedback/ErrorBanner';
import { authService } from '../services/authService';
import { useSessionStore } from '../../../stores/useSessionStore';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const colors = useThemeColors();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setSession = useSessionStore((state) => state.setSession);

  const validate = (): boolean => {
    if (!email.trim()) {
      setErrorMessage('Por favor, ingresa tu correo electrónico.');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMessage('El formato de correo no es válido.');
      return false;
    }
    if (password.length < 6) {
      setErrorMessage('La contraseña debe tener al menos 6 caracteres.');
      return false;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return false;
    }
    return true;
  };

  const handleRegister = async () => {
    setErrorMessage(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const response = await authService.signUpWithEmail(email, password, fullName);

      if (response.data.session) {
        setSession(response.data.session);
        return;
      }

      // Si no devolvió sesión directa, intentar iniciar sesión inmediatamente
      try {
        const loginResponse = await authService.signInWithEmail(email, password);
        if (loginResponse.data.session) {
          setSession(loginResponse.data.session);
          return;
        }
      } catch (_loginErr) {
        // En caso de que el servidor aún requiera confirmación
      }

      Alert.alert(
        'Cuenta Creada',
        'Tu cuenta ha sido creada exitosamente. Ya puedes iniciar sesión con tu correo y contraseña.',
        [{ text: 'Iniciar Sesión', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error: any) {
      setErrorMessage(error?.message || 'Ocurrió un error al registrar la cuenta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.keyboardView, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Image
            source={require('../../../../assets/fitlife-logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Únete a FitLife<Text style={[styles.plusSign, { color: colors.primary }]}>+</Text>
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Regístrate para empezar a controlar tu nutrición y hábitos.
          </Text>
        </View>

        {errorMessage && (
          <ErrorBanner
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        )}

        <View style={styles.form}>
          <Input
            label="Nombre Completo"
            placeholder="Ej. Carlos Martínez"
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
          />

          <Input
            label="Correo Electrónico"
            placeholder="tu@correo.com"
            value={email}
            onChangeText={(val) => {
              setEmail(val);
              if (errorMessage) setErrorMessage(null);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Input
            label="Contraseña"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChangeText={(val) => {
              setPassword(val);
              if (errorMessage) setErrorMessage(null);
            }}
            isPassword
            autoCapitalize="none"
          />

          <Input
            label="Confirmar Contraseña"
            placeholder="Repite tu contraseña"
            value={confirmPassword}
            onChangeText={(val) => {
              setConfirmPassword(val);
              if (errorMessage) setErrorMessage(null);
            }}
            isPassword
            autoCapitalize="none"
          />

          <Button
            title="Registrarse"
            onPress={handleRegister}
            loading={loading}
            size="lg"
            style={styles.submitButton}
          />
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>¿Ya tienes una cuenta? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={[styles.loginLink, { color: colors.primary }]}>Inicia sesión</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoImage: {
    width: 105,
    height: 105,
    marginBottom: Spacing.xs,
  },
  title: {
    ...Typography.title,
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: 0.5,
  },
  plusSign: {
    color: Colors.primary,
    fontWeight: '900',
  },
  subtitle: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
    maxWidth: 290,
    lineHeight: 18,
  },
  form: {
    marginBottom: Spacing.lg,
  },
  submitButton: {
    marginTop: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  footerText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  loginLink: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '700',
  },
});
