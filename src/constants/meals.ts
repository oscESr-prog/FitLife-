import { MealType } from '../types/food';

export interface MealTypeOption {
  type: MealType;
  label: string;
  icon: string; // Emoji representativo
  description: string;
}

export const MEAL_TYPES: MealTypeOption[] = [
  {
    type: 'breakfast',
    label: 'Desayuno',
    icon: 'breakfast',
    description: 'Primera comida del día',
  },
  {
    type: 'lunch',
    label: 'Comida',
    icon: 'lunch',
    description: 'Comida principal de la tarde',
  },
  {
    type: 'dinner',
    label: 'Cena',
    icon: 'dinner',
    description: 'Comida ligera de la noche',
  },
  {
    type: 'snack',
    label: 'Snack 1',
    icon: 'snack',
    description: 'Bocadillos y colaciones',
  },
];

export const MEAL_LABEL_MAP: Record<MealType, string> = {
  breakfast: 'Desayuno',
  lunch: 'Comida',
  dinner: 'Cena',
  snack: 'Snack 1',
};
