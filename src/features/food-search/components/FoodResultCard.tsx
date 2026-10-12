import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FoodSearchResult } from '../../../types/food';
import { Colors, Spacing, BorderRadius, Typography } from '../../../constants/theme';
import { Badge } from '../../../components/ui/Badge';

interface FoodResultCardProps {
  item: FoodSearchResult;
  onSelect: (item: FoodSearchResult) => void;
}

export const FoodResultCard: React.FC<FoodResultCardProps> = ({ item, onSelect }) => {
  const { macrosPer100g } = item;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onSelect(item)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
          </Text>
          {Boolean(item.brand) && (
            <Text style={styles.brand} numberOfLines={1}>
              {item.brand}
            </Text>
          )}
        </View>

        <View style={styles.caloriesContainer}>
          <Text style={styles.caloriesValue}>{macrosPer100g.calories}</Text>
          <Text style={styles.caloriesUnit}>kcal / 100g</Text>
        </View>
      </View>

      <View style={styles.macrosRow}>
        <Badge
          label="P:"
          value={`${macrosPer100g.proteinG}g`}
          color={Colors.protein}
        />
        <Badge
          label="C:"
          value={`${macrosPer100g.carbsG}g`}
          color={Colors.carbs}
        />
        <Badge
          label="G:"
          value={`${macrosPer100g.fatG}g`}
          color={Colors.fat}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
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
    color: Colors.textPrimary,
  },
  brand: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  caloriesContainer: {
    alignItems: 'flex-end',
  },
  caloriesValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.calories,
  },
  caloriesUnit: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },
});
