import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DailyNutritionTotals } from '../../../types/food';
import { Colors, Spacing, BorderRadius, Typography } from '../../../constants/theme';
import { formatDisplayDate, addDays } from '../../../utils/date';

interface DailyMacroHeaderProps {
  selectedDate: string;
  onDateChange: (newDate: string) => void;
  totals: DailyNutritionTotals;
}

export const DailyMacroHeader: React.FC<DailyMacroHeaderProps> = ({
  selectedDate,
  onDateChange,
  totals,
}) => {
  return (
    <View style={styles.container}>
      {/* Date Navigation Bar */}
      <View style={styles.dateBar}>
        <TouchableOpacity
          onPress={() => onDateChange(addDays(selectedDate, -1))}
          style={styles.dateArrow}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.arrowText}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.dateTitle}>{formatDisplayDate(selectedDate)}</Text>

        <TouchableOpacity
          onPress={() => onDateChange(addDays(selectedDate, 1))}
          style={styles.dateArrow}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.arrowText}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Main Totals Card */}
      <View style={styles.summaryCard}>
        <View style={styles.caloriesRow}>
          <View>
            <Text style={styles.caloriesLabel}>Calorías Totales</Text>
            <Text style={styles.itemsCount}>{totals.totalItems} alimentos registrados</Text>
          </View>
          <View style={styles.caloriesNumberContainer}>
            <Text style={styles.caloriesNumber}>{totals.calories}</Text>
            <Text style={styles.caloriesUnit}>kcal</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Macros Breakdown Row */}
        <View style={styles.macrosRow}>
          <View style={styles.macroColumn}>
            <View style={[styles.macroDot, { backgroundColor: Colors.protein }]} />
            <Text style={styles.macroValue}>{totals.proteinG}g</Text>
            <Text style={styles.macroName}>Proteínas</Text>
          </View>

          <View style={styles.macroColumn}>
            <View style={[styles.macroDot, { backgroundColor: Colors.carbs }]} />
            <Text style={styles.macroValue}>{totals.carbsG}g</Text>
            <Text style={styles.macroName}>Carbos</Text>
          </View>

          <View style={styles.macroColumn}>
            <View style={[styles.macroDot, { backgroundColor: Colors.fat }]} />
            <Text style={styles.macroValue}>{totals.fatG}g</Text>
            <Text style={styles.macroName}>Grasas</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  dateArrow: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  arrowText: {
    fontSize: 28,
    color: Colors.textPrimary,
    fontWeight: '300',
  },
  dateTitle: {
    ...Typography.subtitle,
    fontSize: 17,
    fontWeight: '700',
  },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  caloriesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  caloriesLabel: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  itemsCount: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  caloriesNumberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  caloriesNumber: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.calories,
  },
  caloriesUnit: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroColumn: {
    alignItems: 'center',
  },
  macroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  macroValue: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  macroName: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
