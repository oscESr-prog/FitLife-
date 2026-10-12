import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CreateFoodLogInput, DailyNutritionTotals, FoodLogEntry } from '../../../types/food';
import { foodLogService } from '../services/foodLogService';
import { useSessionStore } from '../../../stores/useSessionStore';
import { sumMacroNutrients } from '../../food-search/utils/macroCalculations';

export function useDailyLogs(date: string) {
  const user = useSessionStore((state) => state.user);

  const query = useQuery<FoodLogEntry[], Error>({
    queryKey: ['daily-logs', user?.id, date],
    queryFn: async () => {
      if (!user) return [];
      return foodLogService.getDailyFoodLogs(user.id, date);
    },
    enabled: Boolean(user?.id && date),
  });

  const totals: DailyNutritionTotals = {
    ...sumMacroNutrients(query.data || []),
    totalItems: query.data?.length || 0,
  };

  return {
    ...query,
    logs: query.data || [],
    totals,
  };
}

export function useCreateFoodLog(date: string) {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);

  return useMutation<FoodLogEntry, Error, CreateFoodLogInput>({
    mutationFn: async (input) => {
      if (!user) {
        throw new Error('Debes iniciar sesión para registrar alimentos.');
      }
      return foodLogService.createFoodLog(user.id, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-logs', user?.id, date] });
    },
  });
}

export function useDeleteFoodLog(date: string) {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);

  return useMutation<void, Error, string>({
    mutationFn: async (logId) => {
      return foodLogService.deleteFoodLog(logId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-logs', user?.id, date] });
    },
  });
}
