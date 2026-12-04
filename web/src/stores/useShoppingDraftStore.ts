import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StoreChainId } from '../api/database.types';

export interface ShoppingDraftItem {
  productId: string;
  name: string;
  storeChain: StoreChainId;
  brand: string;
  category: string;
  packageLabel: string;
  packageWeightG: number;
  isLiquid: boolean;
  estimatedPriceMxn: number;
  calories100g: number;
  protein100g: number;
  carbs100g: number;
  sugars100g: number;
  fat100g: number;
  satFat100g: number;
  fiber100g: number;
  sodiumMg100g: number;
  units: number;
  checked: boolean;
}

interface ShoppingDraftState {
  listName: string;
  items: ShoppingDraftItem[];
  pendingQuickSearch: string | null;
  setListName: (name: string) => void;
  addOrIncrement: (item: Omit<ShoppingDraftItem, 'units' | 'checked'>) => void;
  setUnits: (productId: string, units: number) => void;
  toggleChecked: (productId: string) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  replaceItems: (listName: string, items: ShoppingDraftItem[]) => void;
  setPendingQuickSearch: (q: string | null) => void;
}

export const useShoppingDraftStore = create<ShoppingDraftState>()(
  persist(
    (set) => ({
      listName: 'Mi Despensa Semanal FitLife+',
      items: [],
      pendingQuickSearch: null,

      setListName: (name) => set({ listName: name }),

      addOrIncrement: (incoming) =>
        set((state) => {
          const existing = state.items.find((i) => i.productId === incoming.productId);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.productId === incoming.productId ? { ...i, units: i.units + 1 } : i
              ),
            };
          }
          return {
            items: [...state.items, { ...incoming, units: 1, checked: false }],
          };
        }),

      setUnits: (productId, units) =>
        set((state) => ({
          items:
            units <= 0
              ? state.items.filter((i) => i.productId !== productId)
              : state.items.map((i) => (i.productId === productId ? { ...i, units } : i)),
        })),

      toggleChecked: (productId) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId ? { ...i, checked: !i.checked } : i
          ),
        })),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),

      clearCart: () => set({ items: [] }),

      replaceItems: (listName, items) => set({ listName, items }),

      setPendingQuickSearch: (q) => set({ pendingQuickSearch: q }),
    }),
    {
      name: 'fitlife-shopping-draft-v1',
      partialize: (state) => ({ listName: state.listName, items: state.items }),
    }
  )
);
