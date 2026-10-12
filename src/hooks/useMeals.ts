import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DailySummaryData, MealItem, AddMealItemInput } from '../types/food';
import { mealsService } from '../services/meals';
import { useSessionStore } from '../stores/useSessionStore';

/**
 * Hook para consultar comidas, alimentos y metas del perfil para una fecha dada.
 */
export function useDailyLog(date: string) {
  const user = useSessionStore((state) => state.user);

  return useQuery<DailySummaryData, Error>({
    queryKey: ['daily-summary', user?.id, date],
    queryFn: () => mealsService.fetchDailyLog(date),
    enabled: Boolean(user?.id && date),
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
}

/**
 * Hook de mutación para actualizar la porción (gramos) y recalcular macros de un alimento.
 */
export function useUpdateItemMutation(date: string) {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);

  return useMutation<MealItem, Error, { itemId: string; newQty: number }>({
    mutationFn: ({ itemId, newQty }) =>
      mealsService.updateMealItem(itemId, newQty),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['daily-summary', user?.id, date],
      });
      queryClient.invalidateQueries({
        queryKey: ['daily-logs', user?.id, date],
      });
    },
  });
}

/**
 * Hook de mutación para eliminar un alimento y su comida padre si queda vacía.
 */
export function useDeleteItemMutation(date: string) {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);

  return useMutation<void, Error, string>({
    mutationFn: (itemId) => mealsService.deleteMealItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['daily-summary', user?.id, date],
      });
      queryClient.invalidateQueries({
        queryKey: ['daily-logs', user?.id, date],
      });
    },
  });
}

/**
 * Hook de mutación para registrar un alimento creando o reutilizando la comida padre.
 */
export function useAddItemMutation(date: string) {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);

  return useMutation<MealItem, Error, AddMealItemInput>({
    mutationFn: (input) => mealsService.addMealItem(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['daily-summary', user?.id, date],
      });
      queryClient.invalidateQueries({
        queryKey: ['daily-logs', user?.id, date],
      });
    },
  });
}

// Aliases para compatibilidad con código existente
export const useDailySummary = useDailyLog;
export const useUpdateMealItem = useUpdateItemMutation;
export const useDeleteMealItem = useDeleteItemMutation;
export const useAddMealItem = useAddItemMutation;
