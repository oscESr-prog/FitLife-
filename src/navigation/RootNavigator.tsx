import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, StyleSheet } from 'react-native';
import { supabase } from '../api/supabase/client';
import { useSessionStore } from '../stores/useSessionStore';
import { AuthStack } from './AuthStack';
import { MainStack } from './MainStack';
import { LoadingSpinner } from '../components/feedback/LoadingSpinner';
import { Colors } from '../constants/theme';

export const RootNavigator: React.FC = () => {
  const session = useSessionStore((state) => state.session);
  const isInitialized = useSessionStore((state) => state.isInitialized);
  const setSession = useSessionStore((state) => state.setSession);
  const setInitialized = useSessionStore((state) => state.setInitialized);

  useEffect(() => {
    // 1. Fetch initial session from SecureStore via Supabase
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setInitialized(true);
    }).catch((err) => {
      console.warn('Error fetching initial session:', err);
      setInitialized(true);
    });

    // 2. Subscribe to auth state changes (sign in, sign out, token refresh)
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        setSession(currentSession);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [setSession, setInitialized]);

  if (!isInitialized) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner message="Cargando FitLife+..." />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {session ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
