import { FoodSearchResult, MealType } from './food';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainStackParamList = {
  DailySummary: undefined;
  Onboarding: undefined;
  SearchFood: {
    mealType?: MealType;
    date?: string;
  };
  LogFoodModal: {
    food: FoodSearchResult;
    mealType: MealType;
    date: string;
  };
};
