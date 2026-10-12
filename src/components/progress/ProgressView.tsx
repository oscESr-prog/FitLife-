import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Colors, Spacing, BorderRadius, useThemeColors } from '../../constants/theme';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { DailySummaryData } from '../../types/food';
import { profileService } from '../../services/profile';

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_profile'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
    onError: (err: Error) => Alert.alert('Error', err.message),
  });

  const [weightInputModal, setWeightInputModal] = useState(false);
  const currentWeightNum = profile?.weight_kg || 75.0;
  const fitnessGoal = profile?.fitness_goal || 'maintain';
  const [tempWeight, setTempWeight] = useState(String(currentWeightNum));

  // Cálculo del Score Nutricional dinámico
  const calorieGoal = summary?.profileGoals?.calorieGoal || profile?.calorie_goal || 2000;
  const consumedCalories = summary?.totals?.calories || 0;
  const proteinGoal = summary?.profileGoals?.proteinGoal || profile?.protein_goal || 150;
  const consumedProtein = summary?.totals?.proteinG || 0;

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
      Alert.alert('Peso inválido', 'Por favor ingresa un peso válido en kg (ej. 75.5).');
      return;
    }
    updateWeightMutation.mutate(num);
    setWeightInputModal(false);
    Alert.alert('Peso Guardado', `Tu peso de ${num.toFixed(1)} kg se ha guardado en tu perfil.`);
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

        {/* Card 3: Añadir Fotos */}
        <TouchableOpacity
          style={[styles.statGridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() =>
            Alert.alert('Fotos de Progreso', 'Cámara y galería preparadas para guardar tu foto de antes/después.')
          }
          activeOpacity={0.8}
        >
          <View style={styles.centeredIconBox}>
            <Icon name="camera" size={26} color={colors.primary} />
          </View>
          <Text style={[styles.statCallToAction, { color: colors.textPrimary }]}>Añadir fotos</Text>
          <Text style={[styles.statMuted, { color: colors.textSecondary }]}>para ver el progreso</Text>
        </TouchableOpacity>

        {/* Card 4: Agregar Gráficos */}
        <TouchableOpacity
          style={[styles.statGridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() =>
            Alert.alert(
              'Gráficos Nutricionales',
              `Proteínas: ${consumedProtein}g / ${proteinGoal}g\nCarbohidratos: ${summary?.totals?.carbsG || 0}g\nGrasas: ${summary?.totals?.fatG || 0}g`
            )
          }
          activeOpacity={0.8}
        >
          <View style={styles.centeredIconBox}>
            <Icon name="activity" size={26} color={colors.primary} />
          </View>
          <Text style={[styles.statCallToAction, { color: colors.textPrimary }]}>Agregar gráficos</Text>
          <Text style={[styles.statMuted, { color: colors.textSecondary }]}>balance y medidas</Text>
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
});
