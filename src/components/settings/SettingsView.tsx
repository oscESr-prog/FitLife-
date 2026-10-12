import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useThemeColors } from '../../constants/theme';
import { useThemeStore } from '../../stores/useThemeStore';
import { profileService, UserProfileData } from '../../services/profile';
import { supabase } from '../../api/supabase/client';
import { Icon } from '../ui/Icon';

interface SettingsViewProps {
  userEmail?: string;
  profileGoals?: UserProfileData | null;
  onNavigateOnboarding: () => void;
  onSignOut: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  userEmail,
  profileGoals,
  onNavigateOnboarding,
  onSignOut,
}) => {
  const colors = useThemeColors();
  const themeMode = useThemeStore((state) => state.themeMode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);

  const { data: fetchedProfile } = useQuery({
    queryKey: ['user_profile'],
    queryFn: () => profileService.getUserProfile(),
    staleTime: 60_000,
  });

  const effectiveProfile = profileGoals || fetchedProfile;

  // Estados de configuración interactivos
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');
  const [breakfastReminder, setBreakfastReminder] = useState<boolean>(true);
  const [lunchReminder, setLunchReminder] = useState<boolean>(true);
  const [dinnerReminder, setDinnerReminder] = useState<boolean>(true);
  const [waterReminder, setWaterReminder] = useState<boolean>(true);
  const [morningWeightReminder, setMorningWeightReminder] = useState<boolean>(true);
  const [extraSnackEnabled, setExtraSnackEnabled] = useState<boolean>(false);
  const [preWorkoutMealEnabled, setPreWorkoutMealEnabled] = useState<boolean>(false);


  const handleResetPassword = async () => {
    if (!userEmail) return;
    try {
      await supabase.auth.resetPasswordForEmail(userEmail);
      Alert.alert(
        'Correo Enviado',
        `Se ha enviado un enlace para restablecer tu contraseña a ${userEmail}.`
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'No se pudo enviar el correo de restablecimiento.');
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Eliminar Cuenta y Datos',
      '¿Estás seguro de que deseas eliminar permanentemente tu cuenta y todos tus registros biométricos, rutinas y comidas? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar definitivamente',
          style: 'destructive',
          onPress: async () => {
            try {
              const { data: { user } } = await supabase.auth.getUser();
              if (user) {
                await supabase.from('profiles').delete().eq('id', user.id);
                await supabase.from('workout_routines').delete().eq('user_id', user.id);
                await supabase.from('social_posts').delete().eq('user_id', user.id);
                await supabase.auth.signOut();
                onSignOut();
                Alert.alert('Cuenta Eliminada', 'Tu cuenta y todos tus datos personales han sido eliminados.');
              }
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'No se pudo procesar la eliminación.');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Cabecera del Centro de Control / Coach */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Ajustes & Coach
        </Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          Personaliza tu tema, métricas y recordatorios diarios
        </Text>
      </View>

      {/* BLOQUE 0: TEMA DE LA INTERFAZ (NEGRO/BLANCO & BLANCO/NEGRO) */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.primary }]}>
          TEMA DE LA INTERFAZ
        </Text>

        <View style={styles.toggleGroup}>
          <TouchableOpacity
            style={[
              styles.themeOption,
              { backgroundColor: colors.surfaceSecondary },
              themeMode === 'dark' && {
                backgroundColor: colors.pillActive,
              },
            ]}
            onPress={() => setThemeMode('dark')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon
                name="moon"
                size={14}
                color={themeMode === 'dark' ? colors.pillActiveText : colors.textSecondary}
              />
              <Text
                style={[
                  styles.themeOptionText,
                  { color: colors.textSecondary },
                  themeMode === 'dark' && {
                    color: colors.pillActiveText,
                    fontWeight: '800',
                  },
                ]}
              >
                Oscuro
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.themeOption,
              { backgroundColor: colors.surfaceSecondary },
              themeMode === 'light' && {
                backgroundColor: colors.pillActive,
              },
            ]}
            onPress={() => setThemeMode('light')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon
                name="sun"
                size={14}
                color={themeMode === 'light' ? colors.pillActiveText : colors.textSecondary}
              />
              <Text
                style={[
                  styles.themeOptionText,
                  { color: colors.textSecondary },
                  themeMode === 'light' && {
                    color: colors.pillActiveText,
                    fontWeight: '800',
                  },
                ]}
              >
                Claro
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* BLOQUE 1: PERFIL BIOMÉTRICO Y METAS */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.primary }]}>
          PERFIL BIOMÉTRICO & METAS
        </Text>

        <TouchableOpacity
          style={styles.actionRow}
          onPress={onNavigateOnboarding}
          activeOpacity={0.7}
        >
          <View style={styles.rowLeft}>
            <Icon name="target" size={18} color={colors.primary} style={{ marginRight: 12 }} />
            <View>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                Datos Biométricos y Objetivos
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {effectiveProfile?.gender === 'female' ? 'Mujer' : 'Hombre'} •{' '}
                {effectiveProfile?.weight_kg || 75} kg • {effectiveProfile?.height_cm || 175} cm
              </Text>
            </View>
          </View>
          <Text style={[styles.rowChevron, { color: colors.textMuted }]}>›</Text>
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <TouchableOpacity
          style={styles.actionRow}
          onPress={onNavigateOnboarding}
          activeOpacity={0.7}
        >
          <View style={styles.rowLeft}>
            <Icon name="flame" size={18} color={colors.primary} style={{ marginRight: 12 }} />
            <View>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                Metas de Calorías y Macros
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {effectiveProfile?.calorie_goal || 2000} kcal • P: {effectiveProfile?.protein_goal || 150}g | C: {effectiveProfile?.carbs_goal || 200}g | G: {effectiveProfile?.fat_goal || 65}g
              </Text>
            </View>
          </View>
          <Text style={[styles.rowChevron, { color: colors.textMuted }]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* BLOQUE 2: UNIDADES DE MEDIDA */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.primary }]}>
          UNIDADES DE MEDIDA
        </Text>

        <View style={styles.toggleGroup}>
          <TouchableOpacity
            style={[
              styles.unitOption,
              { backgroundColor: colors.surfaceSecondary },
              unitSystem === 'metric' && { backgroundColor: colors.pillActive },
            ]}
            onPress={() => setUnitSystem('metric')}
          >
            <Text
              style={[
                styles.unitText,
                { color: colors.textSecondary },
                unitSystem === 'metric' && { color: colors.pillActiveText, fontWeight: '800' },
              ]}
            >
              Métrico (kg, cm, ml)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.unitOption,
              { backgroundColor: colors.surfaceSecondary },
              unitSystem === 'imperial' && { backgroundColor: colors.pillActive },
            ]}
            onPress={() => setUnitSystem('imperial')}
          >
            <Text
              style={[
                styles.unitText,
                { color: colors.textSecondary },
                unitSystem === 'imperial' && { color: colors.pillActiveText, fontWeight: '800' },
              ]}
            >
              Imperial (lbs, in, oz)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* BLOQUE 4: RECORDATORIOS Y NOTIFICACIONES */}

      <View
        style={[
          styles.sectionCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.primary }]}>
          RECORDATORIOS DIARIOS
        </Text>

        <View style={styles.switchRow}>
          <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
            Desayuno (08:30)
          </Text>
          <Switch
            value={breakfastReminder}
            onValueChange={setBreakfastReminder}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={breakfastReminder ? colors.textInverse : colors.textMuted}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.switchRow}>
          <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
            Comida (14:00)
          </Text>
          <Switch
            value={lunchReminder}
            onValueChange={setLunchReminder}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={lunchReminder ? colors.textInverse : colors.textMuted}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.switchRow}>
          <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
            Cena (20:30)
          </Text>
          <Switch
            value={dinnerReminder}
            onValueChange={setDinnerReminder}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={dinnerReminder ? colors.textInverse : colors.textMuted}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.switchRow}>
          <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
            Recordatorio de agua (cada 2h)
          </Text>
          <Switch
            value={waterReminder}
            onValueChange={setWaterReminder}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={waterReminder ? colors.textInverse : colors.textMuted}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.switchRow}>
          <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
            Pesaje matutino en ayunas
          </Text>
          <Switch
            value={morningWeightReminder}
            onValueChange={setMorningWeightReminder}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={morningWeightReminder ? colors.textInverse : colors.textMuted}
          />
        </View>

      </View>

      {/* BLOQUE 5: CONFIGURACIÓN DE COMIDAS */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.primary }]}>
          ESTRUCTURA DEL DIARIO
        </Text>

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
              Habilitar Snack 2 / Colación
            </Text>
            <Text style={[styles.switchSub, { color: colors.textSecondary }]}>
              Añade un bloque extra de merienda al día
            </Text>
          </View>
          <Switch
            value={extraSnackEnabled}
            onValueChange={setExtraSnackEnabled}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={extraSnackEnabled ? colors.textInverse : colors.textMuted}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
              Comida Pre/Post Entreno
            </Text>
            <Text style={[styles.switchSub, { color: colors.textSecondary }]}>
              Muestra sección para batido o comida peri-workout
            </Text>
          </View>
          <Switch
            value={preWorkoutMealEnabled}
            onValueChange={setPreWorkoutMealEnabled}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={preWorkoutMealEnabled ? colors.textInverse : colors.textMuted}
          />
        </View>
      </View>

      {/* BLOQUE 6: CUENTA Y SEGURIDAD */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.primary }]}>
          CUENTA & SEGURIDAD
        </Text>

        <View style={styles.accountRow}>
          <Text style={[styles.accountEmailLabel, { color: colors.textSecondary }]}>
            Correo de la cuenta:
          </Text>
          <Text style={[styles.accountEmailVal, { color: colors.textPrimary }]}>
            {userEmail}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.securityButton,
            { backgroundColor: colors.surfaceSecondary },
          ]}
          onPress={handleResetPassword}
          activeOpacity={0.8}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Icon name="lock" size={14} color={colors.textPrimary} />
            <Text style={[styles.securityButtonText, { color: colors.textPrimary }]}>
              Cambiar Contraseña
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.securityButton,
            { backgroundColor: 'transparent', borderColor: colors.danger, borderWidth: 1, marginTop: 4 },
          ]}
          onPress={handleDeleteAccount}
          activeOpacity={0.8}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Icon name="trash" size={14} color={colors.danger} />
            <Text style={[styles.securityButtonText, { color: colors.danger }]}>
              Eliminar Cuenta y Datos Personales
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.signOutButton}
          onPress={onSignOut}
          activeOpacity={0.8}
        >
          <Text style={styles.signOutText}>Cerrar Sesión en FitLife+</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 14,
  },
  header: {
    marginBottom: 6,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
  },
  sectionCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rowIcon: {
    fontSize: 22,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  rowSub: {
    fontSize: 12,
  },
  rowChevron: {
    fontSize: 18,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  toggleGroup: {
    flexDirection: 'row',
    gap: 10,
  },
  themeOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: 'center',
  },
  themeOptionText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  unitOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  unitText: {
    fontSize: 12,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchInfo: {
    flex: 1,
    paddingRight: 10,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  switchSub: {
    fontSize: 11,
  },
  accountRow: {
    marginBottom: 12,
  },
  accountEmailLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  accountEmailVal: {
    fontSize: 14,
    fontWeight: '700',
  },
  securityButton: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  securityButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  signOutButton: {
    backgroundColor: '#2D1214',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF453A',
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF453A',
  },
});
