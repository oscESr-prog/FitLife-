import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainStackParamList } from '../types/navigation';
import { DashboardScreen } from '../screens/DashboardScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { SearchFoodScreen } from '../features/food-search/screens/SearchFoodScreen';
import { LogFoodModalScreen } from '../features/food-search/screens/LogFoodModalScreen';
import { useThemeColors } from '../constants/theme';

const Stack = createNativeStackNavigator<MainStackParamList>();

export const MainStack: React.FC = () => {
  const colors = useThemeColors();

  return (
    <Stack.Navigator
      initialRouteName="DailySummary"
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          fontWeight: '700',
        },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="DailySummary"
        component={DashboardScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Onboarding"
        component={OnboardingScreen}
        options={{
          title: 'Perfil Biométrico',
          headerBackTitle: 'Atrás',
        }}
      />

      <Stack.Screen
        name="SearchFood"
        component={SearchFoodScreen}
        options={{
          title: 'Buscar Alimento',
          headerBackTitle: 'Atrás',
        }}
      />

      <Stack.Screen
        name="LogFoodModal"
        component={LogFoodModalScreen}
        options={{
          presentation: 'modal',
          title: 'Registrar Comida',
          headerBackTitle: 'Cancelar',
        }}
      />
    </Stack.Navigator>
  );
};
