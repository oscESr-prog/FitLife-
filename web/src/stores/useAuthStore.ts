import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../api/supabaseClient';

export interface FitLifeProfile {
  id: string;
  email: string;
  fullName: string | null;
  gender: 'male' | 'female';
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: 'sedentary' | 'light' | 'moderate' | 'high';
  fitness_goal: 'cut' | 'maintain' | 'bulk';
  calorie_goal: number;
  protein_goal: number;
  carbs_goal: number;
  fat_goal: number;
}

export const DEMO_PROFILE: FitLifeProfile = {
  id: 'demo-fitlife-user',
  email: 'demo@fitlifeplus.mx',
  fullName: 'Carlos Mendoza',
  gender: 'male',
  age: 28,
  height_cm: 176,
  weight_kg: 78.4,
  activity_level: 'moderate',
  fitness_goal: 'cut',
  calorie_goal: 2150,
  protein_goal: 158,
  carbs_goal: 222,
  fat_goal: 70,
};

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: FitLifeProfile | null;
  isDemo: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateLocalWeight: (weightKg: number) => void;
}

const DEMO_STORAGE_KEY = 'fitlife_web_demo_mode';

function normalizeActivity(val: string | null | undefined): FitLifeProfile['activity_level'] {
  if (val === 'sedentary' || val === 'light' || val === 'moderate' || val === 'high') return val;
  return 'moderate';
}

function normalizeGoal(val: string | null | undefined): FitLifeProfile['fitness_goal'] {
  if (val === 'cut' || val === 'maintain' || val === 'bulk') return val;
  return 'maintain';
}

async function fetchUserProfileFromSupabase(user: User): Promise<FitLifeProfile> {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (!data) {
    return {
      id: user.id,
      email: user.email || '',
      fullName: (user.user_metadata?.full_name as string | undefined) || null,
      gender: 'male',
      age: 26,
      height_cm: 174,
      weight_kg: 75,
      activity_level: 'moderate',
      fitness_goal: 'maintain',
      calorie_goal: 2000,
      protein_goal: 150,
      carbs_goal: 250,
      fat_goal: 70,
    };
  }

  return {
    id: data.id,
    email: data.email || user.email || '',
    fullName: data.full_name,
    gender: data.gender === 'female' ? 'female' : 'male',
    age: data.age ?? 26,
    height_cm: Number(data.height_cm) || 174,
    weight_kg: Number(data.weight_kg) || 75,
    activity_level: normalizeActivity(data.activity_level),
    fitness_goal: normalizeGoal(data.fitness_goal),
    calorie_goal: data.daily_calorie_goal ?? data.calorie_goal ?? 2000,
    protein_goal: Number(data.daily_protein_goal ?? data.protein_goal) || 150,
    carbs_goal: Number(data.daily_carbs_goal ?? data.carbs_goal) || 250,
    fat_goal: Number(data.daily_fats_goal ?? data.fat_goal) || 70,
  };
}

let authSubCleanup: (() => void) | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  isDemo: false,
  isLoading: true,
  isInitialized: false,

  initialize: async () => {
    if (get().isInitialized) return;
    set({ isLoading: true });

    try {
      const savedDemo =
        typeof window !== 'undefined' && window.sessionStorage.getItem(DEMO_STORAGE_KEY) === '1';

      if (savedDemo) {
        set({
          isDemo: true,
          profile: DEMO_PROFILE,
          session: null,
          user: null,
          isLoading: false,
          isInitialized: true,
        });
        return;
      }

      if (!isSupabaseConfigured()) {
        set({ isLoading: false, isInitialized: true });
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        const profile = await fetchUserProfileFromSupabase(data.session.user);
        set({
          session: data.session,
          user: data.session.user,
          profile,
          isDemo: false,
          isLoading: false,
          isInitialized: true,
        });
      } else {
        set({
          session: null,
          user: null,
          profile: null,
          isDemo: false,
          isLoading: false,
          isInitialized: true,
        });
      }

      if (!authSubCleanup) {
        const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
          if (get().isDemo) return;
          if (session?.user) {
            const profile = await fetchUserProfileFromSupabase(session.user);
            set({ session, user: session.user, profile });
          } else {
            set({ session: null, user: null, profile: null });
          }
        });
        authSubCleanup = () => listener.subscription.unsubscribe();
      }
    } catch (error) {
      console.warn('[useAuthStore.initialize] Error inicializando sesión:', error);
      set({ isLoading: false, isInitialized: true });
    }
  },

  signIn: async (email: string, password: string) => {
    if (!isSupabaseConfigured()) {
      throw new Error(
        'Faltan variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en web/.env. Configúralas con tu proyecto FitLife+ o prueba el Modo Demo.'
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session || !data.user) {
      if (error?.message?.toLowerCase().includes('invalid login')) {
        throw new Error('Correo o contraseña incorrectos. Verifica tus credenciales de FitLife+.');
      }
      throw new Error(error?.message || 'No se pudo iniciar sesión en FitLife+.');
    }

    try {
      window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // ignore
    }

    const profile = await fetchUserProfileFromSupabase(data.user);
    set({
      session: data.session,
      user: data.user,
      profile,
      isDemo: false,
      isLoading: false,
      isInitialized: true,
    });
  },

  enterDemoMode: () => {
    try {
      window.sessionStorage.setItem(DEMO_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    set({
      isDemo: true,
      profile: { ...DEMO_PROFILE },
      session: null,
      user: null,
      isLoading: false,
      isInitialized: true,
    });
  },

  signOut: async () => {
    try {
      window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (isSupabaseConfigured() && get().session) {
      await supabase.auth.signOut();
    }
    set({ session: null, user: null, profile: null, isDemo: false });
  },

  refreshProfile: async () => {
    const { user, isDemo } = get();
    if (isDemo || !user || !isSupabaseConfigured()) return;
    const profile = await fetchUserProfileFromSupabase(user);
    set({ profile });
  },

  updateLocalWeight: (weightKg: number) => {
    const current = get().profile;
    if (!current) return;
    set({ profile: { ...current, weight_kg: weightKg } });
  },
}));
