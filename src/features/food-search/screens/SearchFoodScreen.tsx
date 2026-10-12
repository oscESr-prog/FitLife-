import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { FoodSearchResult } from '../../../types/food';
import { Colors, Spacing, Typography, BorderRadius, useThemeColors } from '../../../constants/theme';
import { Input } from '../../../components/ui/Input';
import { FoodResultCard } from '../components/FoodResultCard';
import { useDebounce } from '../hooks/useDebounce';
import { useFoodSearch } from '../hooks/useFoodSearch';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorBanner } from '../../../components/feedback/ErrorBanner';
import { getTodayDateString } from '../../../utils/date';

type Props = NativeStackScreenProps<MainStackParamList, 'SearchFood'>;

export const SearchFoodScreen: React.FC<Props> = ({ route, navigation }) => {
  const colors = useThemeColors();
  const defaultMealType = route.params?.mealType || 'breakfast';
  const defaultDate = route.params?.date || getTodayDateString();

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 400);

  const {
    data: foods = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useFoodSearch(debouncedQuery);

  const handleSelectFood = (food: FoodSearchResult) => {
    navigation.navigate('LogFoodModal', {
      food,
      mealType: defaultMealType,
      date: defaultDate,
    });
  };

  const renderLoadingSkeleton = () => (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3, 4, 5].map((key) => (
        <View key={key} style={styles.skeletonCard}>
          <Skeleton height={20} width="60%" style={{ marginBottom: 8 }} />
          <Skeleton height={14} width="35%" style={{ marginBottom: 12 }} />
          <View style={styles.skeletonRow}>
            <Skeleton height={24} width={60} borderRadius={12} />
            <Skeleton height={24} width={60} borderRadius={12} />
            <Skeleton height={24} width={60} borderRadius={12} />
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.searchHeader}>
          <Input
            placeholder="Buscar alimento (ej. avena, leche, manzana)..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            containerStyle={styles.searchInputContainer}
            autoFocus
            clearButtonMode="while-editing"
          />
          {Boolean(searchQuery) && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setSearchQuery('')}
            >
              <Text style={[styles.clearButtonText, { color: colors.primary }]}>Limpiar</Text>
            </TouchableOpacity>
          )}
        </View>

        {isError && (
          <ErrorBanner
            message={
              error?.message ||
              'No se pudo conectar con la base de datos de alimentos.'
            }
            onRetry={() => refetch()}
          />
        )}

        {isLoading || (isFetching && !foods.length) ? (
          renderLoadingSkeleton()
        ) : debouncedQuery.trim().length < 2 ? (
          <EmptyState
            icon="search"
            title="Encuentra tus alimentos"
            description="Ingresa al menos 2 letras para consultar la información nutricional completa."
          />
        ) : foods.length === 0 ? (
          <EmptyState
            icon="search"
            title="Sin resultados"
            description={`No encontramos resultados para "${debouncedQuery}". Intenta con un término más general.`}
          />
        ) : (
          <FlatList
            data={foods}
            keyExtractor={(item) => item.externalId}
            renderItem={({ item }) => (
              <FoodResultCard item={item} onSelect={handleSelectFood} />
            )}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  searchInputContainer: {
    flex: 1,
    marginBottom: Spacing.xs,
  },
  clearButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  clearButtonText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: Spacing.xxl,
  },
  skeletonContainer: {
    marginTop: Spacing.sm,
  },
  skeletonCard: {
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
