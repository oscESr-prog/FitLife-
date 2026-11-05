import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Colors, Spacing, BorderRadius, useThemeColors } from '../../constants/theme';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { DailySummaryData } from '../../types/food';
import { profileService } from '../../services/profile';
import { useSessionStore } from '../../stores/useSessionStore';
import {
  measurementsService,
  BodyMeasurement,
  MeasurementTrend,
} from '../../services/measurementsService';
import { showCustomAlert, showToastNotification } from '../../stores/useNotificationStore';

interface ProgressViewProps {
  summary: DailySummaryData | null;
  onNavigateOnboarding?: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  summary,
  onNavigateOnboarding,
}) => {
  const colors = useThemeColors();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ['user_profile'],
    queryFn: () => profileService.getUserProfile(),
    staleTime: 60_000,
  });

  const updateWeightMutation = useMutation({
    mutationFn: (newKg: number) => profileService.updateWeight(newKg),
    onSuccess: (_data, newKg) => {
      queryClient.invalidateQueries({ queryKey: ['user_profile'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      showToastNotification(
        'Peso Guardado',
        `Tu peso de ${newKg.toFixed(1)} kg se ha guardado en tu perfil.`,
        'success'
      );
    },
    onError: (err: Error) =>
      showCustomAlert('Error al guardar peso', err.message, undefined, 'error'),
  });

  const sessionUser = useSessionStore((state) => state.user);
  const userId = sessionUser?.id || 'guest';

  // Mediciones corporales
  const { data: measurements = [] } = useQuery({
    queryKey: ['body_measurements', userId],
    queryFn: () => measurementsService.getMeasurements(userId),
  });

  const [measurementsModalVisible, setMeasurementsModalVisible] = useState(false);
  const [measurementsModalTab, setMeasurementsModalTab] = useState<'register' | 'chart'>('register');

  const latestMeasurement = measurements[0] || null;

  // Inputs para toma de medidas
  const [inputWaist, setInputWaist] = useState('');
  const [inputChest, setInputChest] = useState('');
  const [inputLeg, setInputLeg] = useState('');
  const [inputArm, setInputArm] = useState('');
  const [inputHip, setInputHip] = useState('');

  // Pre-llenar con los últimos valores si existen
  useEffect(() => {
    if (latestMeasurement) {
      setInputWaist(String(latestMeasurement.waist_cm));
      setInputChest(String(latestMeasurement.chest_cm));
      setInputLeg(String(latestMeasurement.leg_cm));
      if (latestMeasurement.arm_cm) setInputArm(String(latestMeasurement.arm_cm));
      if (latestMeasurement.hip_cm) setInputHip(String(latestMeasurement.hip_cm));
    }
  }, [latestMeasurement]);

  const measurementTrends = useMemo(
    () => measurementsService.computeTrends(measurements),
    [measurements]
  );

  const waistTrend = measurementTrends.find((t) => t.part === 'waist_cm');

  const addMeasurementMutation = useMutation({
    mutationFn: (data: {
      waist_cm: number;
      chest_cm: number;
      leg_cm: number;
      arm_cm?: number;
      hip_cm?: number;
    }) => measurementsService.addMeasurement(data, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['body_measurements', userId] });
      setMeasurementsModalTab('chart');
      showToastNotification(
        'Medidas Guardadas',
        'Tus medidas corporales se han registrado y comparado con éxito.',
        'success'
      );
    },
    onError: (err: Error) =>
      showCustomAlert('Error al guardar medidas', err.message, undefined, 'error'),
  });

  const handleSaveMeasurements = () => {
    const waist = parseFloat(inputWaist.replace(',', '.'));
    const chest = parseFloat(inputChest.replace(',', '.'));
    const leg = parseFloat(inputLeg.replace(',', '.'));
    const arm = inputArm ? parseFloat(inputArm.replace(',', '.')) : undefined;
    const hip = inputHip ? parseFloat(inputHip.replace(',', '.')) : undefined;

    if (isNaN(waist) || waist < 20 || waist > 250) {
      showCustomAlert(
        'Cintura requerida',
        'Por favor ingresa una medida de cintura válida en cm (ej. 82.5).',
        undefined,
        'warning'
      );
      return;
    }
    if (isNaN(chest) || chest < 20 || chest > 250) {
      showCustomAlert(
        'Pecho requerido',
        'Por favor ingresa una medida de pecho válida en cm (ej. 98.0).',
        undefined,
        'warning'
      );
      return;
    }
    if (isNaN(leg) || leg < 20 || leg > 250) {
      showCustomAlert(
        'Pierna requerida',
        'Por favor ingresa una medida de pierna válida en cm (ej. 58.0).',
        undefined,
        'warning'
      );
      return;
    }

    addMeasurementMutation.mutate({
      waist_cm: waist,
      chest_cm: chest,
      leg_cm: leg,
      arm_cm: arm && !isNaN(arm) ? arm : undefined,
      hip_cm: hip && !isNaN(hip) ? hip : undefined,
    });
  };

  const [weightInputModal, setWeightInputModal] = useState(false);
  const [nutritionModalVisible, setNutritionModalVisible] = useState(false);
  const currentWeightNum = profile?.weight_kg || 75.0;
  const fitnessGoal = profile?.fitness_goal || 'maintain';
  const [tempWeight, setTempWeight] = useState(String(currentWeightNum));

  // Cálculo del Score Nutricional dinámico
  const calorieGoal = summary?.profileGoals?.calorieGoal || profile?.calorie_goal || 2000;
  const consumedCalories = summary?.totals?.calories || 0;
  const proteinGoal = summary?.profileGoals?.proteinGoal || profile?.protein_goal || 150;
  const consumedProtein = summary?.totals?.proteinG || 0;
  const carbsGoal = summary?.profileGoals?.carbsGoal || profile?.carbs_goal || 250;
  const consumedCarbs = summary?.totals?.carbsG || 0;
  const fatGoal = summary?.profileGoals?.fatGoal || profile?.fat_goal || 70;
  const consumedFat = summary?.totals?.fatG || 0;

  // Porcentajes de macros
  const proteinPct = Math.min(100, Math.round((consumedProtein / (proteinGoal || 1)) * 100));
  const carbsPct = Math.min(100, Math.round((consumedCarbs / (carbsGoal || 1)) * 100));
  const fatPct = Math.min(100, Math.round((consumedFat / (fatGoal || 1)) * 100));

  // Distribución calórica de macronutrientes
  const proteinKcal = consumedProtein * 4;
  const carbsKcal = consumedCarbs * 4;
  const fatKcal = consumedFat * 9;
  const totalMacroKcal = proteinKcal + carbsKcal + fatKcal || 1;
  const proteinDistPct = Math.round((proteinKcal / totalMacroKcal) * 100);
  const carbsDistPct = Math.round((carbsKcal / totalMacroKcal) * 100);
  const fatDistPct = Math.round((fatKcal / totalMacroKcal) * 100);

  // Score de 0 a 100 basado en porcentaje de acercamiento a las metas
  const calRatio = Math.min(1, consumedCalories / (calorieGoal || 1));
  const proteinRatio = Math.min(1, consumedProtein / (proteinGoal || 1));
  const nutritionalScore = Math.round((calRatio * 0.6 + proteinRatio * 0.4) * 100);

  const scoreCategory =
    nutritionalScore >= 80 ? 'Excelente' : nutritionalScore >= 45 ? 'Medio' : 'Bajo';
  const scoreColor =
    nutritionalScore >= 80 ? colors.success : nutritionalScore >= 45 ? colors.primary : colors.danger;

  // Peso meta estimado según objetivo fitness
  const targetWeightNum = useMemo(() => {
    if (fitnessGoal === 'cut') return Math.round(currentWeightNum * 0.9 * 10) / 10;
    if (fitnessGoal === 'bulk') return Math.round(currentWeightNum * 1.08 * 10) / 10;
    return currentWeightNum;
  }, [currentWeightNum, fitnessGoal]);

  const startWeightNum = useMemo(() => {
    if (fitnessGoal === 'cut') return Math.round((currentWeightNum + 3.0) * 10) / 10;
    if (fitnessGoal === 'bulk') return Math.round((currentWeightNum - 2.5) * 10) / 10;
    return currentWeightNum;
  }, [currentWeightNum, fitnessGoal]);

  const handleSaveWeight = () => {
    const num = parseFloat(tempWeight.replace(',', '.'));
    if (isNaN(num) || num <= 30 || num >= 300) {
      showCustomAlert(
        'Peso inválido',
        'Por favor ingresa un peso válido en kg (ej. 75.5).',
        undefined,
        'warning'
      );
      return;
    }
    setWeightInputModal(false);
    updateWeightMutation.mutate(num);
  };

  // Cálculo de progreso de peso
  const totalWeightDelta = Math.abs(startWeightNum - targetWeightNum) || 1;
  const currentDelta = Math.abs(startWeightNum - currentWeightNum);
  const weightProgressPct = Math.min(
    100,
    Math.round((currentDelta / totalWeightDelta) * 100)
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>


      {/* 2. SCORE NUTRICIONAL */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Score Nutricional</Text>
        <Text style={[styles.sectionChevron, { color: colors.textSecondary }]}>›</Text>
      </View>

      <View style={[styles.scoreCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.scoreCardHeader, { color: colors.textSecondary }]}>Hoy</Text>
        <View style={styles.circularMeterContainer}>
          {/* Anillo visual del score */}
          <View style={[styles.outerCircle, { borderColor: colors.border }]}>
            <View
              style={[
                styles.innerArc,
                { borderColor: scoreColor, transform: [{ rotate: `${nutritionalScore * 3.6}deg` }] },
              ]}
            />
            <View style={styles.scoreCenter}>
              <Text style={[styles.scoreNumber, { color: colors.textPrimary }]}>{nutritionalScore}</Text>
              <Text style={[styles.scoreLabel, { color: scoreColor }]}>
                {scoreCategory}
              </Text>
            </View>
          </View>
        </View>
        <Text style={[styles.scoreFooterExplanation, { color: colors.textSecondary }]}>
          Has consumido {consumedCalories} de tus {calorieGoal} kcal objetivo hoy ({consumedProtein}g proteína).
        </Text>
      </View>

      {/* 3. OBJETIVO */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Objetivo</Text>
        <TouchableOpacity onPress={onNavigateOnboarding}>
          <Text style={[styles.sectionChevron, { color: colors.textSecondary }]}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.goalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.goalHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon
              name={fitnessGoal === 'cut' ? 'flame' : fitnessGoal === 'bulk' ? 'dumbbell' : 'scale'}
              size={15}
              color={colors.primary}
            />
            <Text style={[styles.goalFlameTitle, { color: colors.textPrimary }]}>
              {fitnessGoal === 'cut'
                ? 'Perder Grasa (Déficit)'
                : fitnessGoal === 'bulk'
                ? 'Ganar Masa Muscular (Superávit)'
                : 'Mantenimiento y Salud'}
            </Text>
          </View>
        </View>

        <View style={styles.weightNumbersRow}>
          <Text style={[styles.currentWeightText, { color: colors.textPrimary }]}>
            {currentWeightNum.toFixed(1)} kg
          </Text>
          <View style={styles.targetIconRow}>
            <Icon name="target" size={13} color={colors.textSecondary} style={{ marginRight: 4 }} />
            <Text style={[styles.targetWeightText, { color: colors.textSecondary }]}>
              {targetWeightNum.toFixed(1)} kg
            </Text>
          </View>
        </View>

        {/* Barra de progreso hacia la meta */}
        <View style={[styles.weightTrack, { backgroundColor: colors.surfaceSecondary }]}>
          <View
            style={[
              styles.weightFill,
              {
                backgroundColor: colors.primary,
                width: `${Math.max(15, weightProgressPct)}%`,
              },
            ]}
          />
        </View>

        <View style={styles.goalFooterRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="calendar" size={13} color={colors.textSecondary} />
            <Text style={[styles.calendarTimelineText, { color: colors.textSecondary }]}>
              {fitnessGoal === 'maintain'
                ? 'Mantener composición corporal'
                : 'Meta estimada en 12 semanas'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.adjustGoalButton,
            {
              backgroundColor: colors.surfaceSecondary,
              borderColor: colors.border,
              borderWidth: 1,
            },
          ]}
          onPress={() => {
            setTempWeight(currentWeightNum.toFixed(1));
            setWeightInputModal(true);
          }}
          activeOpacity={0.8}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Icon name="scale" size={14} color={colors.textPrimary} />
            <Text style={[styles.adjustGoalText, { color: colors.textPrimary }]}>Registrar Peso Actual</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* 4. ESTADÍSTICAS (2x2 GRID) */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Estadísticas</Text>
        <Text style={[styles.sectionChevron, { color: colors.textSecondary }]}>›</Text>
      </View>

      <View style={styles.statsGrid}>
        {/* Card 1: Calorías Semanales */}
        <View style={[styles.statGridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statCardTop}>
            <Icon name="bolt" size={13} color={colors.warning} style={{ marginRight: 6 }} />
            <Text style={[styles.statCardTitle, { color: colors.textSecondary }]}>Calorías</Text>
          </View>
          <Text style={[styles.statBigValue, { color: colors.textPrimary }]}>
            {consumedCalories || 805} <Text style={styles.statUnit}>kcal</Text>
          </Text>
          <Text style={[styles.statSubText, { color: colors.textSecondary }]}>Promedio Semanal</Text>

          {/* Histograma de días L M M J V S D */}
          <View style={styles.histogramRow}>
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, idx) => {
              const heights = [45, 70, 60, 85, 30, 90, 50];
              const isTodayIdx = idx === 0;
              return (
                <View key={idx} style={styles.histogramCol}>
                  <View style={[styles.barBackdrop, { backgroundColor: colors.surfaceSecondary }]}>
                    <View
                      style={[
                        styles.barBar,
                        {
                          height: `${heights[idx]}%`,
                          backgroundColor: isTodayIdx ? colors.primary : colors.border,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.histogramDayLabel, { color: colors.textSecondary }]}>{day}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Card 2: Peso Balanza */}
        <TouchableOpacity
          style={[styles.statGridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setWeightInputModal(true)}
          activeOpacity={0.8}
        >
          <View style={styles.statCardTop}>
            <Icon name="scale" size={13} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.statCardTitle, { color: colors.textSecondary }]}>Peso Balanza</Text>
          </View>
          <View style={styles.chartPlaceholder}>
            <Icon name="trending-up" size={24} color={colors.primary} />
          </View>
          <Text style={[styles.statCallToAction, { color: colors.textPrimary }]}>Registra tu peso</Text>
          <Text style={[styles.statMuted, { color: colors.textSecondary }]}>para ver tu progreso</Text>
        </TouchableOpacity>

        {/* Card 3: Toma tus Medidas */}
        <TouchableOpacity
          style={[styles.statGridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => {
            if (measurements.length > 0) {
              setMeasurementsModalTab('chart');
            } else {
              setMeasurementsModalTab('register');
            }
            setMeasurementsModalVisible(true);
          }}
          activeOpacity={0.8}
        >
          <View style={styles.statCardTop}>
            <Icon name="activity" size={13} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.statCardTitle, { color: colors.textSecondary }]}>Medidas</Text>
          </View>
          {latestMeasurement ? (
            <View style={{ marginVertical: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                <Text style={[styles.statBigValue, { color: colors.textPrimary, marginTop: 0 }]}>
                  {latestMeasurement.waist_cm}
                </Text>
                <Text style={styles.statUnit}>cm cintura</Text>
              </View>
              {waistTrend && waistTrend.delta !== 0 ? (
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color: waistTrend.delta < 0 ? colors.success : colors.primary,
                  }}
                >
                  {waistTrend.delta < 0 ? '↓ ' : '↑ +'}
                  {waistTrend.delta} cm ({waistTrend.status === 'loss' ? 'pérdida' : 'ganancia'})
                </Text>
              ) : (
                <Text style={{ fontSize: 10, color: colors.textMuted }}>
                  {measurements.length} registro{measurements.length > 1 ? 's' : ''}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.centeredIconBox}>
              <Icon name="activity" size={26} color={colors.primary} />
            </View>
          )}
          <Text style={[styles.statCallToAction, { color: colors.textPrimary }]}>Toma tus medidas</Text>
          <Text style={[styles.statMuted, { color: colors.textSecondary }]} numberOfLines={1}>
            cintura, pecho, pierna...
          </Text>
        </TouchableOpacity>

        {/* Card 4: Agregar Gráficos */}
        <TouchableOpacity
          style={[styles.statGridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setNutritionModalVisible(true)}
          activeOpacity={0.8}
        >
          <View style={styles.centeredIconBox}>
            <Icon name="trending-up" size={26} color={colors.primary} />
          </View>
          <Text style={[styles.statCallToAction, { color: colors.textPrimary }]}>Gráficos & Balance</Text>
          <Text style={[styles.statMuted, { color: colors.textSecondary }]}>balance y macros</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL REGISTRO DE PESO */}
      <Modal
        visible={weightInputModal}
        transparent
        animationType="fade"
        onRequestClose={() => setWeightInputModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Icon name="scale" size={20} color={colors.primary} />
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Registrar Peso</Text>
            </View>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Lleva el control de tu evolución corporal pesándote por la mañana en ayunas.
            </Text>

            <TextInput
              style={[
                styles.weightInput,
                {
                  backgroundColor: colors.surfaceSecondary,
                  color: colors.textPrimary,
                  borderColor: colors.borderFocus,
                },
              ]}
              value={tempWeight}
              onChangeText={setTempWeight}
              keyboardType="numeric"
              placeholder="87.2"
              placeholderTextColor={colors.textMuted}
              autoFocus
            />
            <Text style={[styles.kgLabel, { color: colors.textSecondary }]}>Kilogramos (kg)</Text>

            <View style={styles.modalButtons}>
              <Button
                title="Cancelar"
                variant="secondary"
                onPress={() => setWeightInputModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Guardar"
                variant="primary"
                onPress={handleSaveWeight}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL TOMA TUS MEDIDAS & GRÁFICA DE EVOLUCIÓN */}
      <Modal
        visible={measurementsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMeasurementsModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View
            style={[
              styles.measurementsModalContent,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {/* Cabecera */}
            <View style={styles.measurementsModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="activity" size={20} color={colors.primary} />
                <Text style={[styles.modalTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
                  Toma tus medidas
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setMeasurementsModalVisible(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={{ fontSize: 18, color: colors.textMuted }}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Pestañas: Registrar | Gráfica y Evolución */}
            <View
              style={[
                styles.measurementsTabRow,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.measurementsTabBtn,
                  measurementsModalTab === 'register' && { backgroundColor: colors.primary },
                ]}
                onPress={() => setMeasurementsModalTab('register')}
              >
                <Text
                  style={[
                    styles.measurementsTabBtnText,
                    {
                      color:
                        measurementsModalTab === 'register'
                          ? colors.textInverse
                          : colors.textMuted,
                      fontWeight: measurementsModalTab === 'register' ? '700' : '500',
                    },
                  ]}
                >
                  Registrar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.measurementsTabBtn,
                  measurementsModalTab === 'chart' && { backgroundColor: colors.primary },
                ]}
                onPress={() => setMeasurementsModalTab('chart')}
              >
                <Text
                  style={[
                    styles.measurementsTabBtnText,
                    {
                      color:
                        measurementsModalTab === 'chart'
                          ? colors.textInverse
                          : colors.textMuted,
                      fontWeight: measurementsModalTab === 'chart' ? '700' : '500',
                    },
                  ]}
                >
                  Gráfica & Evolución
                </Text>
              </TouchableOpacity>
            </View>

            {/* CONTENIDO TAB 1: REGISTRAR */}
            {measurementsModalTab === 'register' ? (
              <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                <Text
                  style={[
                    styles.modalSubtitle,
                    { color: colors.textSecondary, textAlign: 'left', marginBottom: 12 },
                  ]}
                >
                  Ingresa tus medidas corporales en centímetros (cm) para comparar tu evolución:
                </Text>

                <View style={styles.measureInputGrid}>
                  {/* Cintura */}
                  <View style={styles.measureInputGroup}>
                    <Text style={[styles.measureInputLabel, { color: colors.textPrimary }]}>
                      Cintura (cm) *
                    </Text>
                    <TextInput
                      style={[
                        styles.measureInputField,
                        {
                          backgroundColor: colors.surfaceSecondary,
                          color: colors.textPrimary,
                          borderColor: colors.border,
                        },
                      ]}
                      value={inputWaist}
                      onChangeText={setInputWaist}
                      keyboardType="numeric"
                      placeholder="82.0"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>

                  {/* Pecho */}
                  <View style={styles.measureInputGroup}>
                    <Text style={[styles.measureInputLabel, { color: colors.textPrimary }]}>
                      Pecho (cm) *
                    </Text>
                    <TextInput
                      style={[
                        styles.measureInputField,
                        {
                          backgroundColor: colors.surfaceSecondary,
                          color: colors.textPrimary,
                          borderColor: colors.border,
                        },
                      ]}
                      value={inputChest}
                      onChangeText={setInputChest}
                      keyboardType="numeric"
                      placeholder="98.0"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>

                  {/* Pierna */}
                  <View style={styles.measureInputGroup}>
                    <Text style={[styles.measureInputLabel, { color: colors.textPrimary }]}>
                      Pierna / Muslo (cm) *
                    </Text>
                    <TextInput
                      style={[
                        styles.measureInputField,
                        {
                          backgroundColor: colors.surfaceSecondary,
                          color: colors.textPrimary,
                          borderColor: colors.border,
                        },
                      ]}
                      value={inputLeg}
                      onChangeText={setInputLeg}
                      keyboardType="numeric"
                      placeholder="58.0"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>

                  {/* Brazo */}
                  <View style={styles.measureInputGroup}>
                    <Text style={[styles.measureInputLabel, { color: colors.textPrimary }]}>
                      Brazo / Bíceps (cm)
                    </Text>
                    <TextInput
                      style={[
                        styles.measureInputField,
                        {
                          backgroundColor: colors.surfaceSecondary,
                          color: colors.textPrimary,
                          borderColor: colors.border,
                        },
                      ]}
                      value={inputArm}
                      onChangeText={setInputArm}
                      keyboardType="numeric"
                      placeholder="36.0 (opcional)"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>

                  {/* Cadera */}
                  <View style={styles.measureInputGroup}>
                    <Text style={[styles.measureInputLabel, { color: colors.textPrimary }]}>
                      Cadera (cm)
                    </Text>
                    <TextInput
                      style={[
                        styles.measureInputField,
                        {
                          backgroundColor: colors.surfaceSecondary,
                          color: colors.textPrimary,
                          borderColor: colors.border,
                        },
                      ]}
                      value={inputHip}
                      onChangeText={setInputHip}
                      keyboardType="numeric"
                      placeholder="96.0 (opcional)"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>
                </View>

                <View style={[styles.modalButtons, { marginTop: 16 }]}>
                  <Button
                    title="Cancelar"
                    variant="secondary"
                    onPress={() => setMeasurementsModalVisible(false)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Guardar Medidas"
                    variant="primary"
                    onPress={handleSaveMeasurements}
                    style={{ flex: 1 }}
                  />
                </View>
              </ScrollView>
            ) : (
              /* CONTENIDO TAB 2: GRÁFICA & EVOLUCIÓN (Pérdida / Ganancia) */
              <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
                {measurementTrends.length === 0 ? (
                  <View style={{ alignItems: 'center', paddingVertical: 28 }}>
                    <Icon name="activity" size={32} color={colors.textMuted} />
                    <Text
                      style={[
                        styles.modalSubtitle,
                        { color: colors.textSecondary, marginTop: 12, textAlign: 'center' },
                      ]}
                    >
                      Aún no has registrado ninguna toma de medidas corporales.
                    </Text>
                    <Button
                      title="Registrar mi primera toma"
                      variant="primary"
                      onPress={() => setMeasurementsModalTab('register')}
                      style={{ marginTop: 12 }}
                    />
                  </View>
                ) : (
                  <View>
                    <Text
                      style={[
                        styles.modalSubtitle,
                        { color: colors.textSecondary, textAlign: 'left', marginBottom: 12 },
                      ]}
                    >
                      Evolución corporal ({measurements.length} toma{measurements.length > 1 ? 's' : ''}):
                    </Text>

                    {/* Gráfica de barras de Pérdida / Ganancia */}
                    <View style={styles.chartContainer}>
                      {measurementTrends.map((trend) => {
                        const isLoss = trend.status === 'loss';
                        const isGain = trend.status === 'gain';
                        const barWidth = Math.min(100, Math.max(15, (trend.current / 120) * 100));

                        return (
                          <View
                            key={trend.part}
                            style={[
                              styles.trendCard,
                              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                            ]}
                          >
                            <View style={styles.trendRowTop}>
                              <Text style={[styles.trendLabel, { color: colors.textPrimary }]}>
                                {trend.label}
                              </Text>

                              {/* Badge Pérdida / Ganancia */}
                              <View
                                style={[
                                  styles.trendBadge,
                                  isLoss && { backgroundColor: 'rgba(52, 199, 89, 0.2)' },
                                  isGain && { backgroundColor: 'rgba(0, 122, 255, 0.2)' },
                                  !isLoss && !isGain && { backgroundColor: 'rgba(142, 142, 147, 0.2)' },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.trendBadgeText,
                                    isLoss && { color: colors.success },
                                    isGain && { color: colors.primary },
                                    !isLoss && !isGain && { color: colors.textMuted },
                                  ]}
                                >
                                  {isLoss
                                    ? `↓ ${trend.delta} cm (Pérdida)`
                                    : isGain
                                    ? `↑ +${trend.delta} cm (Ganancia)`
                                    : `= 0.0 cm`}
                                </Text>
                              </View>
                            </View>

                            {/* Valores: Inicial vs Actual */}
                            <View style={styles.trendValuesRow}>
                              <Text style={[styles.trendValText, { color: colors.textSecondary }]}>
                                Inicial:{' '}
                                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                                  {trend.first} cm
                                </Text>
                              </Text>
                              <Text style={[styles.trendValText, { color: colors.textSecondary }]}>
                                Actual:{' '}
                                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                                  {trend.current} cm
                                </Text>
                              </Text>
                            </View>

                            {/* Barra visual proporcional */}
                            <View style={[styles.progressBarTrack, { backgroundColor: colors.border }]}>
                              <View
                                style={[
                                  styles.progressBarFill,
                                  {
                                    width: `${barWidth}%`,
                                    backgroundColor:
                                      trend.part === 'waist_cm' && isLoss
                                        ? colors.success
                                        : isGain
                                        ? colors.primary
                                        : colors.textSecondary,
                                  },
                                ]}
                              />
                            </View>
                          </View>
                        );
                      })}
                    </View>

                    {/* Botón para nueva toma */}
                    <Button
                      title="+ Registrar Nueva Toma"
                      variant="secondary"
                      onPress={() => setMeasurementsModalTab('register')}
                      style={{ marginTop: 14 }}
                    />
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL GRÁFICOS NUTRICIONALES & BALANCE */}
      <Modal
        visible={nutritionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNutritionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.nutritionModalContent,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {/* Cabecera */}
            <View style={styles.measurementsModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="activity" size={20} color={colors.primary} />
                <Text style={[styles.modalTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
                  Balance & Gráficos
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setNutritionModalVisible(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={{ fontSize: 18, color: colors.textMuted }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
              {/* Resumen calórico */}
              <View
                style={[
                  styles.macroModalCard,
                  { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                  <Text style={[styles.macroModalTitle, { color: colors.textPrimary }]}>Calorías del Día</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
                    {consumedCalories} / {calorieGoal} kcal
                  </Text>
                </View>
                <View style={[styles.progressBarTrack, { backgroundColor: colors.border, height: 8 }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${Math.min(100, Math.round((consumedCalories / (calorieGoal || 1)) * 100))}%`,
                        backgroundColor: consumedCalories > calorieGoal ? colors.danger : colors.primary,
                        height: 8,
                      },
                    ]}
                  />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                  <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                    {Math.max(0, calorieGoal - consumedCalories)} kcal restantes
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
                    {Math.round((consumedCalories / (calorieGoal || 1)) * 100)}% de tu meta
                  </Text>
                </View>
              </View>

              {/* Desglose de Macronutrientes */}
              <Text style={[styles.macroSectionLabel, { color: colors.textSecondary }]}>
                DESGLOSE DE MACRONUTRIENTES
              </Text>

              {/* 1. Proteínas */}
              <View
                style={[
                  styles.macroItemRow,
                  { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={[styles.macroDot, { backgroundColor: '#FF453A' }]} />
                    <Text style={[styles.macroName, { color: colors.textPrimary }]}>Proteínas</Text>
                  </View>
                  <Text style={[styles.macroQty, { color: colors.textPrimary }]}>
                    {consumedProtein}g{' '}
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                      / {proteinGoal}g ({proteinPct}%)
                    </Text>
                  </Text>
                </View>
                <View style={[styles.progressBarTrack, { backgroundColor: colors.border, marginTop: 8 }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${proteinPct}%`,
                        backgroundColor: '#FF453A',
                      },
                    ]}
                  />
                </View>
              </View>

              {/* 2. Carbohidratos */}
              <View
                style={[
                  styles.macroItemRow,
                  { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={[styles.macroDot, { backgroundColor: '#FF9F0A' }]} />
                    <Text style={[styles.macroName, { color: colors.textPrimary }]}>Carbohidratos</Text>
                  </View>
                  <Text style={[styles.macroQty, { color: colors.textPrimary }]}>
                    {consumedCarbs}g{' '}
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                      / {carbsGoal}g ({carbsPct}%)
                    </Text>
                  </Text>
                </View>
                <View style={[styles.progressBarTrack, { backgroundColor: colors.border, marginTop: 8 }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${carbsPct}%`,
                        backgroundColor: '#FF9F0A',
                      },
                    ]}
                  />
                </View>
              </View>

              {/* 3. Grasas */}
              <View
                style={[
                  styles.macroItemRow,
                  { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={[styles.macroDot, { backgroundColor: '#0A84FF' }]} />
                    <Text style={[styles.macroName, { color: colors.textPrimary }]}>Grasas</Text>
                  </View>
                  <Text style={[styles.macroQty, { color: colors.textPrimary }]}>
                    {consumedFat}g{' '}
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                      / {fatGoal}g ({fatPct}%)
                    </Text>
                  </Text>
                </View>
                <View style={[styles.progressBarTrack, { backgroundColor: colors.border, marginTop: 8 }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${fatPct}%`,
                        backgroundColor: '#0A84FF',
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Distribución Calórica */}
              <Text style={[styles.macroSectionLabel, { color: colors.textSecondary, marginTop: 14 }]}>
                DISTRIBUCIÓN ENERGÉTICA
              </Text>
              <View style={styles.macroDistRow}>
                <View style={[styles.macroDistPill, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                  <Text style={{ fontSize: 10, color: '#FF453A', fontWeight: '700' }}>PROTEÍNAS</Text>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginTop: 2 }}>
                    {proteinDistPct}%
                  </Text>
                </View>
                <View style={[styles.macroDistPill, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                  <Text style={{ fontSize: 10, color: '#FF9F0A', fontWeight: '700' }}>CARBOS</Text>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginTop: 2 }}>
                    {carbsDistPct}%
                  </Text>
                </View>
                <View style={[styles.macroDistPill, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                  <Text style={{ fontSize: 10, color: '#0A84FF', fontWeight: '700' }}>GRASAS</Text>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginTop: 2 }}>
                    {fatDistPct}%
                  </Text>
                </View>
              </View>

              <Button
                title="Entendido"
                variant="primary"
                onPress={() => setNutritionModalVisible(false)}
                style={{ marginTop: 18 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
  },

  // Banner Sincronizar
  syncBanner: {
    backgroundColor: '#352906',
    borderRadius: 20,
    padding: 16,
    marginBottom: 18,
    position: 'relative',
    borderWidth: 1,
    borderColor: '#4A3B0A',
  },
  closeBannerButton: {
    position: 'absolute',
    top: 12,
    right: 14,
    zIndex: 2,
  },
  closeBannerText: {
    color: '#D4AF37',
    fontSize: 16,
    fontWeight: '700',
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerTexts: {
    flex: 1,
    paddingRight: 10,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#D4C49A',
    marginBottom: 12,
    lineHeight: 16,
  },
  syncNowButton: {
    backgroundColor: '#F5BA13',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignSelf: 'flex-start',
  },
  syncNowText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#000000',
  },
  bannerIconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerScaleIcon: {
    fontSize: 38,
  },

  // Secciones
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sectionChevron: {
    fontSize: 18,
    color: '#8E8E93',
  },

  // Card Score Nutricional
  scoreCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#262629',
  },
  scoreCardHeader: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '600',
    marginBottom: 10,
  },
  circularMeterContainer: {
    marginVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  innerArc: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 8,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
  },
  scoreCenter: {
    alignItems: 'center',
  },
  scoreNumber: {
    fontSize: 40,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  scoreLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  scoreFooterExplanation: {
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 16,
  },

  // Card Objetivo
  goalCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#262629',
  },
  goalHeaderRow: {
    marginBottom: 10,
  },
  goalFlameTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  weightNumbersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  currentWeightText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  targetIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  targetIcon: {
    fontSize: 14,
  },
  targetWeightText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#30D158',
  },
  weightTrack: {
    height: 6,
    backgroundColor: '#2C2C2E',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 12,
  },
  weightFill: {
    height: '100%',
    backgroundColor: '#F5BA13',
    borderRadius: 3,
  },
  goalFooterRow: {
    marginBottom: 12,
  },
  calendarTimelineText: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  adjustGoalButton: {
    backgroundColor: '#F5BA13',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  adjustGoalText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#000000',
  },

  // Cuadrícula 2x2
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statGridCard: {
    width: '48%',
    backgroundColor: '#1C1C1E',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#262629',
    minHeight: 145,
    justifyContent: 'space-between',
  },
  statCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statCardIcon: {
    fontSize: 14,
  },
  statCardTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8E8E93',
  },
  statBigValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  statUnit: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8E8E93',
  },
  statSubText: {
    fontSize: 10,
    color: '#8E8E93',
    marginBottom: 6,
  },
  histogramRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 38,
    marginTop: 4,
  },
  histogramCol: {
    alignItems: 'center',
    gap: 2,
    flex: 1,
  },
  barBackdrop: {
    width: 6,
    height: 28,
    backgroundColor: '#2C2C2E',
    borderRadius: 3,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barBar: {
    width: '100%',
    borderRadius: 3,
  },
  histogramDayLabel: {
    fontSize: 8,
    color: '#8E8E93',
  },
  chartPlaceholder: {
    height: 35,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sparklineLine: {
    color: '#8E8E93',
    letterSpacing: 2,
    fontSize: 14,
  },
  centeredIconBox: {
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bigActionIcon: {
    fontSize: 28,
  },
  statCallToAction: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statMuted: {
    fontSize: 11,
    color: '#8E8E93',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1C1C1E',
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: '#2C2C2E',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  weightInput: {
    backgroundColor: '#2C2C2E',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 20,
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    width: '70%',
    marginBottom: 4,
  },
  kgLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 18,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },

  // Medidas Modal & Gráfica
  measurementsModalContent: {
    backgroundColor: '#1C1C1E',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2C2C2E',
    width: '100%',
    maxHeight: '85%',
  },
  measurementsModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  measurementsTabRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    marginBottom: 16,
  },
  measurementsTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  measurementsTabBtnText: {
    fontSize: 12,
  },
  measureInputGrid: {
    gap: 10,
  },
  measureInputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  measureInputLabel: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  measureInputField: {
    width: 120,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    borderWidth: 1,
  },
  // Gráfica de evolución
  chartContainer: {
    gap: 10,
    marginVertical: 4,
  },
  trendCard: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  trendRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  trendLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  trendBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  trendBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  trendValuesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  trendValText: {
    fontSize: 12,
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },

  // Modal Gráficos Nutricionales
  nutritionModalContent: {
    width: '92%',
    maxWidth: 420,
    maxHeight: '85%',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
  },
  macroModalCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  macroModalTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  macroSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  macroItemRow: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  macroDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  macroName: {
    fontSize: 14,
    fontWeight: '700',
  },
  macroQty: {
    fontSize: 14,
    fontWeight: '700',
  },
  macroDistRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  macroDistPill: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
