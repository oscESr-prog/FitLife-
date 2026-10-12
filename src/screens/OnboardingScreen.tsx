import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../types/navigation';
import { Colors, Spacing, Typography, BorderRadius, useThemeColors } from '../constants/theme';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Icon, IconName } from '../components/ui/Icon';
import {
  ActivityLevel,
  calculateNutritionTargets,
  FitnessGoal,
  Gender,
  UserBiometrics,
} from '../utils/nutritionCalculator';
import { profileService } from '../services/profile';
import { useQueryClient } from '@tanstack/react-query';

export const OnboardingScreen: React.FC = () => {
  const colors = useThemeColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const queryClient = useQueryClient();

  const [gender, setGender] = useState<Gender>('male');
  const [ageText, setAgeText] = useState<string>('25');
  const [heightText, setHeightText] = useState<string>('175');
  const [weightText, setWeightText] = useState<string>('75');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('maintain');
  const [loading, setLoading] = useState<boolean>(false);

  // Precargar perfil existente si el usuario ya lo había configurado
  useEffect(() => {
    let isMounted = true;
    profileService
      .getUserProfile()
      .then((existing) => {
        if (!isMounted || !existing) return;
        if (existing.gender) setGender(existing.gender as Gender);
        if (existing.age) setAgeText(String(existing.age));
        if (existing.height_cm) setHeightText(String(existing.height_cm));
        if (existing.weight_kg) setWeightText(String(existing.weight_kg));
        if (existing.activity_level)
          setActivityLevel(existing.activity_level as ActivityLevel);
        if (existing.fitness_goal)
          setFitnessGoal(existing.fitness_goal as FitnessGoal);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  // Parse numeric values safely
  const parsedAge = Math.max(0, parseInt(ageText, 10) || 0);
  const parsedHeight = Math.max(0, parseFloat(heightText.replace(',', '.')) || 0);
  const parsedWeight = Math.max(0, parseFloat(weightText.replace(',', '.')) || 0);

  // Live calculation of nutrition targets based on current form values
  const projectedGoals = useMemo(() => {
    if (parsedAge <= 0 || parsedHeight <= 0 || parsedWeight <= 0) {
      return null;
    }
    const biometrics: UserBiometrics = {
      gender,
      age: parsedAge,
      height_cm: parsedHeight,
      weight_kg: parsedWeight,
      activity_level: activityLevel,
      fitness_goal: fitnessGoal,
    };
    return calculateNutritionTargets(biometrics);
  }, [gender, parsedAge, parsedHeight, parsedWeight, activityLevel, fitnessGoal]);

  const validate = (): boolean => {
    if (parsedAge < 12 || parsedAge > 110) {
      Alert.alert('Edad inválida', 'Por favor ingresa una edad válida entre 12 y 110 años.');
      return false;
    }
    if (parsedHeight < 80 || parsedHeight > 250) {
      Alert.alert('Altura inválida', 'Por favor ingresa una altura válida en centímetros (ej. 175).');
      return false;
    }
    if (parsedWeight < 30 || parsedWeight > 300) {
      Alert.alert('Peso inválido', 'Por favor ingresa un peso válido en kilogramos (ej. 75).');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate() || !projectedGoals) return;

    setLoading(true);
    try {
      const biometrics: UserBiometrics = {
        gender,
        age: parsedAge,
        height_cm: parsedHeight,
        weight_kg: parsedWeight,
        activity_level: activityLevel,
        fitness_goal: fitnessGoal,
      };

      await profileService.updateUserProfile(biometrics, projectedGoals);

      // Invalidate queries so dashboard pulls fresh goals
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });

      Alert.alert(
        '¡Perfil Configurado!',
        `Tus metas diarias han sido calculadas:\n• ${projectedGoals.daily_calorie_goal} kcal\n• ${projectedGoals.daily_protein_goal}g Proteína\n• ${projectedGoals.daily_carbs_goal}g Carbos\n• ${projectedGoals.daily_fats_goal}g Grasas`,
        [{ text: 'Comenzar', onPress: () => navigation.navigate('DailySummary') }]
      );
    } catch (error: any) {
      Alert.alert(
        'Error al guardar perfil',
        error?.message || 'No se pudo guardar la configuración biométrica en Supabase.'
      );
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
        {/* Header */}
        <View style={styles.header}>
          <View style={{ alignItems: 'center', marginBottom: 12 }}>
            <Icon name="target" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Perfil Biométrico</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Calculamos tus calorías y macronutrientes ideales con base en la fórmula científica Mifflin-St Jeor.
          </Text>
        </View>

        {/* 1. Sexo Biológico */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Sexo Biológico</Text>
          <View style={styles.segmentedRow}>
            <TouchableOpacity
              style={[
                styles.segmentBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
                gender === 'male' && {
                  backgroundColor: colors.pillActive,
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => setGender('male')}
              activeOpacity={0.8}
            >
              <Icon
                name="user"
                size={16}
                color={gender === 'male' ? colors.pillActiveText : colors.textSecondary}
                style={{ marginBottom: 4 }}
              />
              <Text
                style={[
                  styles.segmentText,
                  { color: colors.textSecondary },
                  gender === 'male' && { color: colors.pillActiveText, fontWeight: '700' },
                ]}
              >
                Hombre
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.segmentBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
                gender === 'female' && {
                  backgroundColor: colors.pillActive,
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => setGender('female')}
              activeOpacity={0.8}
            >
              <Icon
                name="user"
                size={16}
                color={gender === 'female' ? colors.pillActiveText : colors.textSecondary}
                style={{ marginBottom: 4 }}
              />
              <Text
                style={[
                  styles.segmentText,
                  { color: colors.textSecondary },
                  gender === 'female' && { color: colors.pillActiveText, fontWeight: '700' },
                ]}
              >
                Mujer
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Medidas Corporales */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Medidas y Edad</Text>
          <View style={styles.inputsRow}>
            <View style={styles.inputCol}>
              <Input
                label="Edad (años)"
                value={ageText}
                onChangeText={setAgeText}
                keyboardType="numeric"
                placeholder="25"
              />
            </View>
            <View style={styles.inputCol}>
              <Input
                label="Altura (cm)"
                value={heightText}
                onChangeText={setHeightText}
                keyboardType="numeric"
                placeholder="175"
              />
            </View>
            <View style={styles.inputCol}>
              <Input
                label="Peso (kg)"
                value={weightText}
                onChangeText={setWeightText}
                keyboardType="decimal-pad"
                placeholder="75"
              />
            </View>
          </View>
        </View>

        {/* 3. Nivel de Actividad */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Nivel de Actividad Física</Text>
          <View style={styles.optionsList}>
            {[
              { id: 'sedentary' as ActivityLevel, label: 'Sedentario', desc: 'Poco o ningún ejercicio, trabajo de escritorio' },
              { id: 'light' as ActivityLevel, label: 'Ligero', desc: 'Ejercicio 1-3 días por semana' },
              { id: 'moderate' as ActivityLevel, label: 'Moderado', desc: 'Ejercicio 3-5 días por semana' },
              { id: 'high' as ActivityLevel, label: 'Alto', desc: 'Entrenamiento intenso 6-7 días por semana' },
            ].map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.optionCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  activityLevel === item.id && {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setActivityLevel(item.id)}
                activeOpacity={0.7}
              >
                <View style={styles.optionHeader}>
                  <Text
                    style={[
                      styles.optionTitle,
                      { color: colors.textPrimary },
                      activityLevel === item.id && { color: colors.primary, fontWeight: '700' },
                    ]}
                  >
                    {item.label}
                  </Text>
                  {activityLevel === item.id && <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>}
                </View>
                <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>{item.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 4. Objetivo Fitness */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Objetivo</Text>
          <View style={styles.segmentedRow}>
            {[
              { id: 'cut' as FitnessGoal, label: 'Definir (-20%)', icon: 'flame' as IconName },
              { id: 'maintain' as FitnessGoal, label: 'Mantener (0%)', icon: 'scale' as IconName },
              { id: 'bulk' as FitnessGoal, label: 'Volumen (+15%)', icon: 'dumbbell' as IconName },
            ].map((goal) => {
              const isActive = fitnessGoal === goal.id;
              return (
                <TouchableOpacity
                  key={goal.id}
                  style={[
                    styles.segmentBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    isActive && {
                      backgroundColor: colors.pillActive,
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={() => setFitnessGoal(goal.id)}
                  activeOpacity={0.8}
                >
                  <Icon
                    name={goal.icon}
                    size={16}
                    color={isActive ? colors.pillActiveText : colors.textSecondary}
                    style={{ marginBottom: 4 }}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      { color: colors.textSecondary },
                      isActive && { color: colors.pillActiveText, fontWeight: '700' },
                    ]}
                  >
                    {goal.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 5. Previsualización de Metas Calculadas */}
        {projectedGoals && (
          <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
            <Text style={[styles.previewHeader, { color: colors.textPrimary }]}>Tus Metas Diarias Calculadas</Text>

            <View style={styles.caloriesPreview}>
              <Text style={[styles.previewCaloriesValue, { color: colors.calories }]}>
                {projectedGoals.daily_calorie_goal}
              </Text>
              <Text style={[styles.previewCaloriesUnit, { color: colors.textSecondary }]}>kcal / día</Text>
            </View>

            <View style={[styles.macrosPreviewRow, { borderTopColor: colors.border }]}>
              <View style={styles.macroCol}>
                <Text style={[styles.macroVal, { color: colors.protein }]}>
                  {projectedGoals.daily_protein_goal}g
                </Text>
                <Text style={[styles.macroLbl, { color: colors.textSecondary }]}>Proteínas</Text>
              </View>

              <View style={styles.macroCol}>
                <Text style={[styles.macroVal, { color: colors.carbs }]}>
                  {projectedGoals.daily_carbs_goal}g
                </Text>
                <Text style={[styles.macroLbl, { color: colors.textSecondary }]}>Carbos</Text>
              </View>

              <View style={styles.macroCol}>
                <Text style={[styles.macroVal, { color: colors.fat }]}>
                  {projectedGoals.daily_fats_goal}g
                </Text>
                <Text style={[styles.macroLbl, { color: colors.textSecondary }]}>Grasas</Text>
              </View>
            </View>
          </View>
        )}

        {/* Botón de Guardado */}
        <Button
          title="Guardar y Comenzar"
          onPress={handleSave}
          loading={loading}
          size="lg"
          style={styles.saveButton}
        />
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
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  emoji: {
    fontSize: 48,
    marginBottom: Spacing.xs,
  },
  title: {
    ...Typography.title,
    fontSize: 26,
    color: Colors.textPrimary,
  },
  subtitle: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    paddingVertical: 12,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  segmentIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  segmentText: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  segmentTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  inputsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  inputCol: {
    flex: 1,
  },
  optionsList: {
    gap: Spacing.xs,
  },
  optionCard: {
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  optionCardActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  optionTitle: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  optionTitleActive: {
    color: Colors.primaryDark,
  },
  checkIcon: {
    fontSize: 16,
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  optionDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  previewCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    marginBottom: Spacing.lg,
  },
  previewHeader: {
    ...Typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: Colors.primaryDark,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  caloriesPreview: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
    marginBottom: Spacing.sm,
  },
  previewCaloriesValue: {
    fontSize: 34,
    fontWeight: '900',
    color: Colors.calories,
  },
  previewCaloriesUnit: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  macrosPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSecondary,
    paddingTop: Spacing.sm,
  },
  macroCol: {
    alignItems: 'center',
  },
  macroVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  macroLbl: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  saveButton: {
    marginTop: Spacing.sm,
  },
});
