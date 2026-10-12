import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { MealType } from '../../../types/food';
import { Colors, Spacing, Typography, BorderRadius } from '../../../constants/theme';
import { MEAL_TYPES } from '../../../constants/meals';
import { getTodayDateString } from '../../../utils/date';
import { useDailyLogs, useDeleteFoodLog } from '../hooks/useDailyLogs';
import { DailyMacroHeader } from '../components/DailyMacroHeader';
import { MealSection } from '../components/MealSection';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { ErrorBanner } from '../../../components/feedback/ErrorBanner';
import { useSessionStore } from '../../../stores/useSessionStore';

type Props = NativeStackScreenProps<MainStackParamList, 'DailySummary'>;

export const DailySummaryScreen: React.FC<Props> = ({ navigation }) => {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());

  const user = useSessionStore((state) => state.user);
  const signOut = useSessionStore((state) => state.signOut);

  const {
    logs,
    totals,
    isLoading,
    isRefetching,
    isError,
    error,
    refetch,
  } = useDailyLogs(selectedDate);

  const deleteLogMutation = useDeleteFoodLog(selectedDate);

  const handleAddFood = (mealType: MealType) => {
    navigation.navigate('SearchFood', {
      mealType,
      date: selectedDate,
    });
  };

  const handleDeleteItem = async (logId: string) => {
    try {
      await deleteLogMutation.mutateAsync(logId);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'No se pudo eliminar el registro.');
    }
  };

  const handleSignOut = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro de que deseas salir?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar Sesión',
        style: 'destructive',
        onPress: () => signOut(),
      },
    ]);
  };

  const renderSkeletons = () => (
    <View style={styles.skeletonContainer}>
      <Skeleton height={140} borderRadius={16} style={{ marginBottom: 16 }} />
      {[1, 2, 3, 4].map((i) => (
        <Skeleton
          key={i}
          height={90}
          borderRadius={16}
          style={{ marginBottom: 12 }}
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.greeting}>Hola,</Text>
          <Text style={styles.userEmail} numberOfLines={1}>
            {user?.email || 'Usuario'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleSignOut}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.signOutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {isError && (
          <ErrorBanner
            message={error?.message || 'Error al cargar registros del día.'}
            onRetry={() => refetch()}
          />
        )}

        {isLoading ? (
          renderSkeletons()
        ) : (
          <>
            {/* Daily Totals & Date Switcher */}
            <DailyMacroHeader
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              totals={totals}
            />

            {/* Meal Sections */}
            <View style={styles.mealsContainer}>
              {MEAL_TYPES.map((meal) => {
                const mealItems = logs.filter(
                  (item) => item.mealType === meal.type
                );
                return (
                  <MealSection
                    key={meal.type}
                    mealType={meal.type}
                    items={mealItems}
                    onAddFood={handleAddFood}
                    onDeleteItem={handleDeleteItem}
                  />
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  greeting: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  userEmail: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.textPrimary,
    maxWidth: 220,
  },
  signOutButton: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  signOutText: {
    ...Typography.caption,
    color: Colors.danger,
    fontWeight: '600',
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  skeletonContainer: {
    paddingTop: Spacing.sm,
  },
  mealsContainer: {
    marginTop: Spacing.xs,
  },
});
