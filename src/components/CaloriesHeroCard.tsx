import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useThemeColors, Spacing, BorderRadius } from '../constants/theme';
import { MacroNutrients, ProfileGoals } from '../types/food';
import { Icon } from './ui/Icon';

interface CaloriesHeroCardProps {
  totals: MacroNutrients;
  profileGoals: ProfileGoals | null;
  onEditGoals?: () => void;
  onFinishDay?: () => void;
}

export const CaloriesHeroCard: React.FC<CaloriesHeroCardProps> = ({
  totals,
  profileGoals,
  onEditGoals,
  onFinishDay,
}) => {
  const colors = useThemeColors();

  const targetCalories = profileGoals?.calorieGoal || 2000;
  const targetProtein = profileGoals?.proteinGoal || 150;
  const targetCarbs = profileGoals?.carbsGoal || 200;
  const targetFat = profileGoals?.fatGoal || 65;

  const consumedCalories = totals.calories;
  const remainingCalories = Math.max(0, targetCalories - consumedCalories);

  const minCalorieRange = Math.round(targetCalories * 0.9);
  const maxCalorieRange = Math.round(targetCalories * 1.1);

  const remainingProtein = Math.max(0, Math.round(targetProtein - totals.proteinG));
  const remainingCarbs = Math.max(0, Math.round(targetCarbs - totals.carbsG));
  const remainingFat = Math.max(0, Math.round(targetFat - totals.fatG));

  const proteinPercent = Math.min(100, Math.round((totals.proteinG / (targetProtein || 1)) * 100));
  const carbsPercent = Math.min(100, Math.round((totals.carbsG / (targetCarbs || 1)) * 100));
  const fatPercent = Math.min(100, Math.round((totals.fatG / (targetFat || 1)) * 100));
  const calPercent = Math.min(100, Math.round((consumedCalories / (targetCalories || 1)) * 100));

  return (
    <View style={styles.outerContainer}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {/* Fila Superior */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onEditGoals}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
          >
            <Icon name="pencil" size={14} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onEditGoals}
            style={styles.titleWithChevron}
            activeOpacity={0.7}
          >
            <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>
              kcal restantes
            </Text>
            <Text style={[styles.chevronIcon, { color: colors.textSecondary }]}>
              ›
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
          >
            <Text style={[styles.moreIcon, { color: colors.textSecondary }]}>
              •••
            </Text>
          </TouchableOpacity>
        </View>

        {/* Gran Número de Calorías Restantes */}
        <View style={styles.centerSection}>
          <Text style={[styles.bigCaloriesNumber, { color: colors.textPrimary }]}>
            {remainingCalories.toLocaleString()}
          </Text>

          {/* Barra de Rango Calórico */}
          <View style={styles.gaugeContainer}>
            <View
              style={[
                styles.gaugeTrack,
                { backgroundColor: colors.surfaceSecondary },
              ]}
            >
              <View
                style={[
                  styles.gaugeFill,
                  { width: `${calPercent}%`, backgroundColor: colors.primary },
                ]}
              />
            </View>
            <View style={styles.gaugeLabels}>
              <Text style={[styles.gaugeRangeText, { color: colors.textMuted }]}>
                {minCalorieRange.toLocaleString()}
              </Text>
              <Text style={[styles.gaugeRangeText, { color: colors.textMuted }]}>
                {maxCalorieRange.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* 3 Columnas de Macronutrientes */}
        <View style={styles.macrosRow}>
          {/* Proteínas */}
          <View style={styles.macroCol}>
            <View style={styles.macroHeader}>
              <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>
                Proteínas
              </Text>
              <Text style={[styles.macroChevron, { color: colors.textSecondary }]}>
                ›
              </Text>
            </View>
            <Text
              style={[styles.macroRemainingText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {remainingProtein} g resta...
            </Text>
            <View
              style={[
                styles.macroBarTrack,
                { backgroundColor: colors.surfaceSecondary },
              ]}
            >
              <View
                style={[
                  styles.macroBarFill,
                  {
                    width: `${proteinPercent}%`,
                    backgroundColor: colors.protein,
                  },
                ]}
              />
            </View>
          </View>

          {/* Carbs */}
          <View style={styles.macroCol}>
            <View style={styles.macroHeader}>
              <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>
                Carbs
              </Text>
              <Text style={[styles.macroChevron, { color: colors.textSecondary }]}>
                ›
              </Text>
            </View>
            <Text
              style={[styles.macroRemainingText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {remainingCarbs} g resta...
            </Text>
            <View
              style={[
                styles.macroBarTrack,
                { backgroundColor: colors.surfaceSecondary },
              ]}
            >
              <View
                style={[
                  styles.macroBarFill,
                  {
                    width: `${carbsPercent}%`,
                    backgroundColor: colors.carbs,
                  },
                ]}
              />
            </View>
          </View>

          {/* Grasas */}
          <View style={styles.macroCol}>
            <View style={styles.macroHeader}>
              <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>
                Grasas
              </Text>
              <Text style={[styles.macroChevron, { color: colors.textSecondary }]}>
                ›
              </Text>
            </View>
            <Text
              style={[styles.macroRemainingText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {remainingFat} g resta...
            </Text>
            <View
              style={[
                styles.macroBarTrack,
                { backgroundColor: colors.surfaceSecondary },
              ]}
            >
              <View
                style={[
                  styles.macroBarFill,
                  {
                    width: `${fatPercent}%`,
                    backgroundColor: colors.fat,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Botón Terminar Día */}
        <TouchableOpacity
          style={[
            styles.finishDayButton,
            { backgroundColor: colors.surfaceSecondary },
          ]}
          onPress={onFinishDay}
          activeOpacity={0.8}
        >
          <Text style={[styles.finishDayText, { color: colors.textPrimary }]}>
            Terminar Día
          </Text>
        </TouchableOpacity>
      </View>

      {/* Puntos de paginación */}
      <View style={styles.carouselDots}>
        <View
          style={[
            styles.carouselDot,
            styles.activeCarouselDot,
            { backgroundColor: colors.primary },
          ]}
        />
        <View
          style={[
            styles.carouselDot,
            { backgroundColor: colors.border },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  card: {
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    borderWidth: 1,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  pencilIcon: {
    fontSize: 14,
  },
  titleWithChevron: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '500',
  },
  chevronIcon: {
    fontSize: 14,
  },
  moreIcon: {
    fontSize: 14,
    letterSpacing: -1,
  },
  centerSection: {
    alignItems: 'center',
    marginBottom: 18,
  },
  bigCaloriesNumber: {
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  gaugeContainer: {
    width: '80%',
    alignItems: 'center',
  },
  gaugeTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 6,
  },
  gaugeFill: {
    height: '100%',
    borderRadius: 2,
  },
  gaugeLabels: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gaugeRangeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  macroCol: {
    flex: 1,
  },
  macroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginBottom: 2,
  },
  macroLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  macroChevron: {
    fontSize: 12,
  },
  macroRemainingText: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  macroBarTrack: {
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  macroBarFill: {
    height: '100%',
    borderRadius: 1.5,
  },
  finishDayButton: {
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishDayText: {
    fontSize: 13,
    fontWeight: '700',
  },
  carouselDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  carouselDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  activeCarouselDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
