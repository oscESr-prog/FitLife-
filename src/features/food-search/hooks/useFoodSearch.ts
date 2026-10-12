import { useQuery } from '@tanstack/react-query';
import { FoodSearchResult } from '../../../types/food';
import { searchService } from '../services/searchService';

export function useFoodSearch(debouncedQuery: string) {
  const isEnabled = debouncedQuery.trim().length >= 2;

  return useQuery<FoodSearchResult[], Error>({
    queryKey: ['food-search', debouncedQuery.trim().toLowerCase()],
    queryFn: () => searchService.search(debouncedQuery),
    enabled: isEnabled,
    staleTime: 1000 * 60 * 10, // 10 minutes cache
    retry: 1,
  });
}
