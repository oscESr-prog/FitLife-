import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/theme';
import { MacroNutrients, ProfileGoals } from '../types/food';

interface ProgressBarRowProps {
  label: string;
  current: number;
  goal: number;
  unit: string;
  color: string;
  isHero?: boolean;
}

export const ProgressBarRow: React.FC<ProgressBarRowProps> = ({
  label,
  current,
  goal,
  unit,
  color,
  isHero = false,
}) => {
  const safeGoal = goal > 0 ? goal : 1;
  const rawPercentage = (current / safeGoal) * 100;
  const percentage = Math.round(rawPercentage);
  const isOverGoal = percentage > 100;

  // Clamped width for the progress track
  const barWidthPercent = `${Math.min(100, Math.max(0, percentage))}%` as `${number}%`;

  return (
    <View style={[styles.rowContainer, isHero && styles.heroRowContainer]}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, isHero && styles.heroLabel]}>{label}</Text>
        <View style={styles.numbersRow}>
          <Text style={[styles.currentNumber, isHero && styles.heroCurrentNumber]}>
            {current}{' '}
            <Text style={styles.goalNumber}>
              / {goal} {unit}
            </Text>
          </Text>
          <Text
            style={[
              styles.percentageText,
              { color: isOverGoal ? Colors.danger : color },
              isHero && styles.heroPercentageText,
            ]}
          >
            {percentage}%
          </Text>
        </View>
      </View>

      {/* Progress Track */}
      <View
        style={[
          styles.track,
          isHero ? styles.heroTrack : styles.standardTrack,
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: barWidthPercent,
              backgroundColor: isOverGoal ? Colors.warning : color,
            },
          ]}
        />
      </View>

      {isOverGoal && (
        <Text style={styles.overflowNotice}>
          +{current - goal} {unit} sobre el objetivo diario
        </Text>
      )}
    </View>
  );
};

interface MacroProgressBarProps {
  totals: MacroNutrients;
  goals: ProfileGoals;
  style?: ViewStyle;
}

export const MacroProgressBar: React.FC<MacroProgressBarProps> = ({
  totals,
  goals,
  style,
}) => {
  return (
    <View style={[styles.card, style]}>
      {/* Hero: Calorías */}
      <ProgressBarRow
        label="Calorías"
        current={totals.calories}
        goal={goals.calorieGoal}
        unit="kcal"
        color={Colors.calories}
        isHero
      />

      <View style={styles.divider} />

      {/* Macronutrientes: Proteínas, Carbohidratos, Grasas */}
      <View style={styles.macrosContainer}>
        <ProgressBarRow
          label="Proteínas"
          current={totals.proteinG}
          goal={goals.proteinGoal}
          unit="g"
          color={Colors.protein}
        />

        <ProgressBarRow
          label="Carbohidratos"
          current={totals.carbsG}
          goal={goals.carbsGoal}
          unit="g"
          color={Colors.carbs}
        />

        <ProgressBarRow
          label="Grasas"
          current={totals.fatG}
          goal={goals.fatGoal}
          unit="g"
          color={Colors.fat}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  rowContainer: {
    marginBottom: Spacing.sm,
  },
  heroRowContainer: {
    marginBottom: Spacing.xs,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.xs,
  },
  label: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  heroLabel: {
    ...Typography.subtitle,
    fontSize: 18,
    fontWeight: '700',
  },
  numbersRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
  },
  currentNumber: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  heroCurrentNumber: {
    fontSize: 16,
    fontWeight: '800',
  },
  goalNumber: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontWeight: '400',
  },
  percentageText: {
    ...Typography.caption,
    fontWeight: '800',
  },
  heroPercentageText: {
    fontSize: 14,
  },
  track: {
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  standardTrack: {
    height: 8,
  },
  heroTrack: {
    height: 12,
  },
  fill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },
  overflowNotice: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.warning,
    fontWeight: '600',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  macrosContainer: {
    gap: Spacing.xs,
  },
});
