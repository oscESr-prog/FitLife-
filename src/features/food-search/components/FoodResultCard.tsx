import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FoodSearchResult } from '../../../types/food';
import { Spacing, BorderRadius, Typography, useThemeColors } from '../../../constants/theme';
import { Badge } from '../../../components/ui/Badge';

interface FoodResultCardProps {
  item: FoodSearchResult;
  onSelect: (item: FoodSearchResult) => void;
}

export const FoodResultCard: React.FC<FoodResultCardProps> = ({ item, onSelect }) => {
  const { macrosPer100g } = item;
  const colors = useThemeColors();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
      onPress={() => onSelect(item)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>
            {item.name}
          </Text>
          {Boolean(item.brand) && (
            <Text style={[styles.brand, { color: colors.textSecondary }]} numberOfLines={1}>
              {item.brand}
            </Text>
          )}
        </View>

        <View style={styles.caloriesContainer}>
          <Text style={[styles.caloriesValue, { color: colors.calories }]}>
            {macrosPer100g.calories}
          </Text>
          <Text style={[styles.caloriesUnit, { color: colors.textMuted }]}>
            kcal / 100g
          </Text>
        </View>
      </View>

      <View style={styles.macrosRow}>
        <Badge
          label="P:"
          value={`${macrosPer100g.proteinG}g`}
          color={colors.protein}
        />
        <Badge
          label="C:"
          value={`${macrosPer100g.carbsG}g`}
          color={colors.carbs}
        />
        <Badge
          label="G:"
          value={`${macrosPer100g.fatG}g`}
          color={colors.fat}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  titleContainer: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  name: {
    ...Typography.body,
    fontWeight: '600',
  },
  brand: {
    ...Typography.caption,
    marginTop: 2,
  },
  caloriesContainer: {
    alignItems: 'flex-end',
  },
  caloriesValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  caloriesUnit: {
    ...Typography.caption,
    fontSize: 10,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },
});
