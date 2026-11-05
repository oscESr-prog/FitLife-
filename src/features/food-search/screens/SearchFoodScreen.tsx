import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { FoodSearchResult } from '../../../types/food';
import { Colors, Spacing, Typography, BorderRadius, useThemeColors } from '../../../constants/theme';
import { Input } from '../../../components/ui/Input';
import { FoodResultCard } from '../components/FoodResultCard';
import { useDebounce } from '../hooks/useDebounce';
import { useFoodSearch } from '../hooks/useFoodSearch';
import { searchService } from '../services/searchService';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorBanner } from '../../../components/feedback/ErrorBanner';
import { getTodayDateString } from '../../../utils/date';

type Props = NativeStackScreenProps<MainStackParamList, 'SearchFood'>;

export const SearchFoodScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const safeTopPadding =
    Platform.OS === 'android'
      ? Math.max(insets.top, RNStatusBar.currentHeight || 28)
      : insets.top;

  const colors = useThemeColors();
  const defaultMealType = route.params?.mealType || 'breakfast';
  const defaultDate = route.params?.date || getTodayDateString();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const debouncedQuery = useDebounce(searchQuery, 300);

  const categories = useMemo(() => searchService.getCategories(), []);

  const isSearching = debouncedQuery.trim().length >= 2;

  const {
    data: searchResults = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useFoodSearch(debouncedQuery);

  // Cuando no hay búsqueda de texto activa, mostrar catálogo curado por categoría seleccionada
  const popularFoods = useMemo(() => {
    if (isSearching) return [];
    return searchService.getPopular(selectedCategory);
  }, [isSearching, selectedCategory]);

  const displayedFoods = isSearching ? searchResults : popularFoods;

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
        <View key={key} style={[styles.skeletonCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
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
    <View
      style={[
        styles.safeArea,
        {
          backgroundColor: colors.background,
          paddingTop: safeTopPadding,
        },
      ]}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.searchHeader}>
          <Input
            placeholder="Buscar alimento (ej. pechuga, huevo, arroz, avena)..."
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              if (selectedCategory !== 'Todos' && text.length > 0) {
                setSelectedCategory('Todos');
              }
            }}
            containerStyle={styles.searchInputContainer}
            autoFocus={false}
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

        {/* Categorías de filtro rápido (visibles cuando no hay texto o para filtrar) */}
        {!isSearching && (
          <View style={styles.categoriesSection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesList}
            >
              {categories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: isActive ? colors.primary : colors.surface,
                        borderColor: isActive ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        {
                          color: isActive
                            ? (colors.primary === '#FFFFFF' ? '#000000' : '#FFFFFF')
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Encabezado descriptivo de la lista */}
        <View style={styles.listHeaderContainer}>
          <Text style={[styles.listHeaderTitle, { color: colors.textPrimary }]}>
            {isSearching
              ? `Resultados encontrados (${displayedFoods.length})`
              : `🌟 Catálogo verificado • ${selectedCategory}`}
          </Text>
          <Text style={[styles.listHeaderSubtitle, { color: colors.textSecondary }]}>
            {isSearching
              ? 'Datos nutricionales limpios y verificados por 100g'
              : 'Toca un alimento común para registrarlo de inmediato'}
          </Text>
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

        {isLoading || (isFetching && isSearching && !displayedFoods.length) ? (
          renderLoadingSkeleton()
        ) : isSearching && displayedFoods.length === 0 ? (
          <EmptyState
            icon="search"
            title="Sin resultados"
            description={`No encontramos "${debouncedQuery}" en el catálogo verificado. Intenta con un nombre más genérico (ej. pollo, arroz, huevo).`}
          />
        ) : (
          <FlatList
            data={displayedFoods}
            keyExtractor={(item) => item.externalId}
            renderItem={({ item }) => (
              <FoodResultCard item={item} onSelect={handleSelectFood} />
            )}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
    </View>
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
  categoriesSection: {
    marginVertical: Spacing.xs,
  },
  categoriesList: {
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryChipText: {
    ...Typography.caption,
    fontWeight: '600',
    fontSize: 12,
  },
  listHeaderContainer: {
    marginVertical: Spacing.xs,
    paddingHorizontal: 2,
  },
  listHeaderTitle: {
    ...Typography.bodySmall,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listHeaderSubtitle: {
    ...Typography.caption,
    fontSize: 11,
    marginTop: 2,
  },
  listContent: {
    paddingTop: Spacing.xs,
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
