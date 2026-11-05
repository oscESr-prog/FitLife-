export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          gender: 'male' | 'female' | null;
          age: number | null;
          height_cm: number | null;
          weight_kg: number | null;
          activity_level: string | null;
          fitness_goal: string | null;
          calorie_goal: number | null;
          protein_goal: number | null;
          carbs_goal: number | null;
          fat_goal: number | null;
          daily_calorie_goal: number | null;
          daily_protein_goal: number | null;
          daily_carbs_goal: number | null;
          daily_fats_goal: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          gender?: 'male' | 'female' | null;
          age?: number | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          activity_level?: string | null;
          fitness_goal?: string | null;
          calorie_goal?: number | null;
          protein_goal?: number | null;
          carbs_goal?: number | null;
          fat_goal?: number | null;
          daily_calorie_goal?: number | null;
          daily_protein_goal?: number | null;
          daily_carbs_goal?: number | null;
          daily_fats_goal?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          gender?: 'male' | 'female' | null;
          age?: number | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          activity_level?: string | null;
          fitness_goal?: string | null;
          calorie_goal?: number | null;
          protein_goal?: number | null;
          carbs_goal?: number | null;
          fat_goal?: number | null;
          daily_calorie_goal?: number | null;
          daily_protein_goal?: number | null;
          daily_carbs_goal?: number | null;
          daily_fats_goal?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      meals: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          type?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      meal_items: {
        Row: {
          id: string;
          meal_id: string;
          name: string;
          brand: string | null;
          quantity: number;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          meal_id: string;
          name: string;
          brand?: string | null;
          quantity: number;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          meal_id?: string;
          name?: string;
          brand?: string | null;
          quantity?: number;
          calories?: number;
          protein?: number;
          carbs?: number;
          fat?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      food_logs: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          brand: string | null;
          external_food_id: string | null;
          meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
          serving_size_g: number;
          calories: number;
          protein_g: number;
          carbs_g: number;
          fat_g: number;
          logged_date: string;
          consumed_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          brand?: string | null;
          external_food_id?: string | null;
          meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
          serving_size_g: number;
          calories: number;
          protein_g: number;
          carbs_g: number;
          fat_g: number;
          logged_date?: string;
          consumed_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          brand?: string | null;
          external_food_id?: string | null;
          meal_type?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
          serving_size_g?: number;
          calories?: number;
          protein_g?: number;
          carbs_g?: number;
          fat_g?: number;
          logged_date?: string;
          consumed_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workout_routines: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          exercises: unknown;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          exercises?: unknown;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string | null;
          exercises?: unknown;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      social_posts: {

        Row: {
          id: string;
          user_id: string;
          author_name: string;
          caption: string;
          image_url: string | null;
          post_type: 'foto' | 'receta' | 'comentario';
          likes_count: number;
          dislikes_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          author_name: string;
          caption: string;
          image_url?: string | null;
          post_type?: 'foto' | 'receta' | 'comentario';
          likes_count?: number;
          dislikes_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          author_name?: string;
          caption?: string;
          image_url?: string | null;
          post_type?: 'foto' | 'receta' | 'comentario';
          likes_count?: number;
          dislikes_count?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      social_reactions: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          reaction_type: 'like' | 'dislike';
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          reaction_type: 'like' | 'dislike';
          created_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          user_id?: string;
          reaction_type?: 'like' | 'dislike';
          created_at?: string;
        };
        Relationships: [];
      };
      verified_foods: {
        Row: {
          id: string;
          name: string;
          category: string;
          brand: string | null;
          serving_size_g: number;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          keywords: string[];
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          category: string;
          brand?: string | null;
          serving_size_g?: number;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          keywords?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          category?: string;
          brand?: string | null;
          serving_size_g?: number;
          calories?: number;
          protein?: number;
          carbs?: number;
          fat?: number;
          keywords?: string[];
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      upsert_reaction: {
        Args: { p_post_id: string; p_user_id: string; p_reaction: string };
        Returns: void;
      };
    };
    Enums: {
      meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    };
  };
}
