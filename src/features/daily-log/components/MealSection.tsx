import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { FoodLogEntry, MealType } from '../../../types/food';
import { Colors, Spacing, BorderRadius, Typography } from '../../../constants/theme';
import { MEAL_TYPES } from '../../../constants/meals';
import { Badge } from '../../../components/ui/Badge';
import { Icon, IconName } from '../../../components/ui/Icon';

interface MealSectionProps {
  mealType: MealType;
  items: FoodLogEntry[];
  onAddFood: (mealType: MealType) => void;
  onDeleteItem: (id: string) => void;
}

export const MealSection: React.FC<MealSectionProps> = ({
  mealType,
  items,
  onAddFood,
  onDeleteItem,
}) => {
  const mealConfig = MEAL_TYPES.find((m) => m.type === mealType);
  const title = mealConfig?.label || mealType;
  const iconName = (mealConfig?.icon as IconName) || 'lunch';

  const totalCalories = items.reduce((sum, item) => sum + item.calories, 0);

  const confirmDelete = (item: FoodLogEntry) => {
    Alert.alert(
      'Eliminar Alimento',
      `¿Deseas eliminar "${item.name}" de tus registros?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => onDeleteItem(item.id),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Icon name={iconName} size={18} color={Colors.textPrimary} style={styles.icon} />
          <Text style={styles.title}>{title}</Text>
        </View>

        <View style={styles.headerRight}>
          <Text style={styles.caloriesText}>
            {totalCalories} <Text style={styles.caloriesSub}>kcal</Text>
          </Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => onAddFood(mealType)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.addButtonText}>+ Añadir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Food items list */}
      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Sin alimentos registrados</Text>
        </View>
      ) : (
        <View style={styles.itemsList}>
          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.itemSub}>
                  {item.servingSizeG}g {Boolean(item.brand) && `• ${item.brand}`}
                </Text>
              </View>

              <View style={styles.itemMacros}>
                <Text style={styles.itemCalories}>{item.calories} kcal</Text>
                <View style={styles.badgesRow}>
                  <Badge label="P" value={`${item.proteinG}g`} color={Colors.protein} />
                  <Badge label="C" value={`${item.carbsG}g`} color={Colors.carbs} />
                  <Badge label="G" value={`${item.fatG}g`} color={Colors.fat} />
                </View>
              </View>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => confirmDelete(item)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.deleteText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  icon: {
    marginRight: Spacing.xs,
  },
  title: {
    ...Typography.subtitle,
    fontSize: 16,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  caloriesText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  caloriesSub: {
    fontSize: 12,
    fontWeight: '400',
    color: Colors.textSecondary,
  },
  addButton: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  addButtonText: {
    ...Typography.caption,
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  emptyState: {
    paddingVertical: Spacing.sm,
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  itemsList: {
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSecondary,
    paddingTop: Spacing.xs,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSecondary,
    gap: Spacing.xs,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  itemSub: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  itemMacros: {
    alignItems: 'flex-end',
    marginRight: Spacing.xs,
  },
  itemCalories: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 3,
  },
  deleteButton: {
    padding: 4,
  },
  deleteText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '700',
  },
});
