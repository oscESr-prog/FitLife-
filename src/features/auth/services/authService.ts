import { AuthResponse, Session } from '@supabase/supabase-js';
import { supabase } from '../../../api/supabase/client';

export const authService = {
  async signUpWithEmail(
    email: string,
    password: string,
    fullName?: string
  ): Promise<AuthResponse> {
    const response = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName?.trim() || '',
        },
      },
    });

    if (response.error) {
      throw response.error;
    }

    return response;
  },

  async signInWithEmail(email: string, password: string): Promise<AuthResponse> {
    const response = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (response.error) {
      throw response.error;
    }

    return response;
  },

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }
  },

  async getSession(): Promise<Session | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      throw error;
    }
    return data.session;
  },
};
