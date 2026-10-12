import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { MealType } from '../../../types/food';
import { Colors, Spacing, Typography, BorderRadius } from '../../../constants/theme';
import { MEAL_TYPES } from '../../../constants/meals';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { calculateMacrosForServing } from '../utils/macroCalculations';
import { useCreateFoodLog } from '../../daily-log/hooks/useDailyLogs';
import { useAddMealItem } from '../../../services/meals';

type Props = NativeStackScreenProps<MainStackParamList, 'LogFoodModal'>;

export const LogFoodModalScreen: React.FC<Props> = ({ route, navigation }) => {
  const { food, mealType: initialMealType, date } = route.params;

  const [selectedMealType, setSelectedMealType] = useState<MealType>(initialMealType);
  const [servingGramsText, setServingGramsText] = useState<string>('100');

  const createLogMutation = useCreateFoodLog(date);
  const addMealItemMutation = useAddMealItem(date);

  const gramsNumber = useMemo(() => {
    const parsed = parseFloat(servingGramsText.replace(',', '.'));
    return isNaN(parsed) || parsed < 0 ? 0 : parsed;
  }, [servingGramsText]);

  // Recalculate macros in real time based on grams
  const computedMacros = useMemo(() => {
    return calculateMacrosForServing(food.macrosPer100g, gramsNumber);
  }, [food.macrosPer100g, gramsNumber]);

  const handleQuickAdd = (grams: number) => {
    setServingGramsText(String(grams));
  };

  const handleSave = async () => {
    if (gramsNumber <= 0) {
      Alert.alert('Porción inválida', 'Por favor ingresa una cantidad mayor a 0 gramos.');
      return;
    }

    try {
      // Guardar en meals y meal_items (Sprint 2)
      await addMealItemMutation.mutateAsync({
        mealType: selectedMealType,
        date,
        name: food.name,
        brand: food.brand,
        quantity: gramsNumber,
        calories: computedMacros.calories,
        protein: computedMacros.proteinG,
        carbs: computedMacros.carbsG,
        fat: computedMacros.fatG,
      });

      // Sincronizar food_logs de respaldo
      createLogMutation
        .mutateAsync({
          name: food.name,
          brand: food.brand,
          externalFoodId: food.externalId,
          mealType: selectedMealType,
          servingSizeG: gramsNumber,
          calories: computedMacros.calories,
          proteinG: computedMacros.proteinG,
          carbsG: computedMacros.carbsG,
          fatG: computedMacros.fatG,
          loggedDate: date,
        })
        .catch(() => {});

      // Volver al Dashboard
      navigation.navigate('DailySummary');
    } catch (error: any) {
      const msg: string = error?.message || '';
      if (msg.includes('row-level security') || msg.includes('violates row-level security')) {
        Alert.alert(
          'Permiso denegado (RLS en Supabase)',
          'La tabla "meals" tiene RLS habilitado pero falta la política de INSERT. Por favor, ejecuta el script "fix-rls-meals.sql" en el SQL Editor de Supabase.',
          [{ text: 'Entendido' }]
        );
      } else {
        Alert.alert(
          'Error al guardar',
          msg || 'No se pudo registrar el alimento en la base de datos.'
        );
      }
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Food Overview Card */}
        <View style={styles.card}>
          <Text style={styles.foodName}>{food.name}</Text>
          {Boolean(food.brand) && <Text style={styles.foodBrand}>{food.brand}</Text>}
          <Text style={styles.baseInfoText}>
            Valores base por 100g: {food.macrosPer100g.calories} kcal | P: {food.macrosPer100g.proteinG}g | C: {food.macrosPer100g.carbsG}g | G: {food.macrosPer100g.fatG}g
          </Text>
        </View>

        {/* Meal Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Momento del día</Text>
          <View style={styles.mealPillsRow}>
            {MEAL_TYPES.map((item) => {
              const isSelected = selectedMealType === item.type;
              return (
                <TouchableOpacity
                  key={item.type}
                  style={[
                    styles.mealPill,
                    isSelected && styles.mealPillSelected,
                  ]}
                  onPress={() => setSelectedMealType(item.type)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.mealPillIcon}>{item.icon}</Text>
                  <Text
                    style={[
                      styles.mealPillText,
                      isSelected && styles.mealPillTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Serving Size Adjustment */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cantidad consumida (gramos)</Text>
          <Input
            value={servingGramsText}
            onChangeText={setServingGramsText}
            placeholder="100"
            keyboardType="decimal-pad"
            style={styles.gramsInput}
          />

          {/* Quick Serving Chips */}
          <View style={styles.quickChipsRow}>
            {[50, 100, 150, 200, 250].map((amount) => (
              <TouchableOpacity
                key={amount}
                style={[
                  styles.quickChip,
                  gramsNumber === amount && styles.quickChipActive,
                ]}
                onPress={() => handleQuickAdd(amount)}
              >
                <Text
                  style={[
                    styles.quickChipText,
                    gramsNumber === amount && styles.quickChipTextActive,
                  ]}
                >
                  {amount}g
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Real-time Recalculated Macros Snapshot */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Macronutrientes calculados ({gramsNumber}g)
          </Text>

          <View style={styles.macrosGrid}>
            <View style={[styles.macroCard, { borderColor: Colors.calories }]}>
              <Text style={[styles.macroValue, { color: Colors.calories }]}>
                {computedMacros.calories}
              </Text>
              <Text style={styles.macroLabel}>Calorías (kcal)</Text>
            </View>

            <View style={[styles.macroCard, { borderColor: Colors.protein }]}>
              <Text style={[styles.macroValue, { color: Colors.protein }]}>
                {computedMacros.proteinG}g
              </Text>
              <Text style={styles.macroLabel}>Proteínas</Text>
            </View>

            <View style={[styles.macroCard, { borderColor: Colors.carbs }]}>
              <Text style={[styles.macroValue, { color: Colors.carbs }]}>
                {computedMacros.carbsG}g
              </Text>
              <Text style={styles.macroLabel}>Carbohidratos</Text>
            </View>

            <View style={[styles.macroCard, { borderColor: Colors.fat }]}>
              <Text style={[styles.macroValue, { color: Colors.fat }]}>
                {computedMacros.fatG}g
              </Text>
              <Text style={styles.macroLabel}>Grasas</Text>
            </View>
          </View>
        </View>

        {/* Action Button */}
        <Button
          title="Guardar Registro"
          onPress={handleSave}
          loading={addMealItemMutation.isPending || createLogMutation.isPending}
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
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  card: {
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  foodName: {
    ...Typography.subtitle,
    fontSize: 20,
    color: Colors.textPrimary,
  },
  foodBrand: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  baseInfoText: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mealPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  mealPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  mealPillSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  mealPillIcon: {
    fontSize: 16,
  },
  mealPillText: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  mealPillTextSelected: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  gramsInput: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  quickChipsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  quickChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  quickChipText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  quickChipTextActive: {
    color: Colors.textInverse,
  },
  macrosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  macroCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  macroValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  macroLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  saveButton: {
    marginTop: Spacing.md,
  },
});
