export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type StoreChainId =
  | 'bodega_aurrera'
  | 'chedraui'
  | 'walmart'
  | 'soriana'
  | 'heb'
  | 'costco'
  | 'sams_club'
  | 'city_club';

export type StoreFormat = 'supermercado' | 'club_precios';
export type BlogCategory = 'alimentacion' | 'recomendaciones' | 'fitlife';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type PantryStatus = 'available' | 'low' | 'out';
export type PantrySource = 'shopping_list' | 'manual' | 'ai_scan';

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
          weight_kg?: number | null;
        };
        Update: {
          weight_kg?: number | null;
          full_name?: string | null;
          calorie_goal?: number | null;
          protein_goal?: number | null;
          carbs_goal?: number | null;
          fat_goal?: number | null;
        };
        Relationships: [];
      };
      meals: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          type: MealType;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          type: MealType;
        };
        Update: {
          date?: string;
          type?: MealType;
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
        };
        Update: {
          quantity?: number;
          calories?: number;
          protein?: number;
          carbs?: number;
          fat?: number;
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
        Insert: never;
        Update: never;
        Relationships: [];
      };
      weight_logs: {
        Row: {
          id: string;
          user_id: string;
          weight_kg: number;
          logged_date: string;
          source: 'mobile_sync' | 'web';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          weight_kg: number;
          logged_date?: string;
          source?: 'mobile_sync' | 'web';
        };
        Update: {
          weight_kg?: number;
          logged_date?: string;
          source?: 'mobile_sync' | 'web';
        };
        Relationships: [];
      };
      blog_posts: {
        Row: {
          id: string;
          slug: string;
          title: string;
          category: BlogCategory;
          excerpt: string;
          content_md: string;
          read_time_min: number;
          author_name: string;
          tags: string[];
          featured: boolean;
          published_at: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      user_pantry_items: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          brand: string | null;
          quantity_g: number;
          unit_label: string;
          category: string;
          status: PantryStatus;
          nutrition_per_100g: Json;
          source: PantrySource;
          client_mutation_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          brand?: string | null;
          quantity_g?: number;
          unit_label?: string;
          category?: string;
          status?: PantryStatus;
          nutrition_per_100g?: Json;
          source?: PantrySource;
          client_mutation_id?: string | null;
        };
        Update: {
          name?: string;
          brand?: string | null;
          quantity_g?: number;
          unit_label?: string;
          category?: string;
          status?: PantryStatus;
          nutrition_per_100g?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_price_cache: {
        Row: {
          id: string;
          cache_key: string;
          query: string;
          store_chain: string;
          city: string;
          provider: string;
          results: Json;
          fetched_at: string;
          expires_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      ai_insights_cache: {
        Row: {
          id: string;
          user_id: string;
          insight_type: 'coach_score' | 'coach_predictions' | 'cart_optimization';
          period_key: string;
          payload: Json;
          created_at: string;
          expires_at: string;
        };
        Insert: {
          user_id: string;
          insight_type: 'coach_score' | 'coach_predictions' | 'cart_optimization';
          period_key: string;
          payload: Json;
        };
        Update: {
          payload?: Json;
          expires_at?: string;
        };
        Relationships: [];
      };
      shopping_lists: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          store_chain: string;
          total_estimated_mxn: number;
          client_mutation_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          store_chain: string;
          total_estimated_mxn?: number;
          client_mutation_id?: string | null;
        };
        Update: {
          name?: string;
          store_chain?: string;
          total_estimated_mxn?: number;
        };
        Relationships: [];
      };
      shopping_list_items: {
        Row: {
          id: string;
          shopping_list_id: string;
          store_product_id: string | null;
          product_name: string;
          store_chain: string;
          brand: string | null;
          package_label: string | null;
          package_weight_g: number;
          units: number;
          estimated_price_mxn: number;
          product_url: string | null;
          image_url: string | null;
          calories_100g: number;
          protein_100g: number;
          carbs_100g: number;
          sugars_100g: number;
          fat_100g: number;
          sat_fat_100g: number;
          fiber_100g: number;
          sodium_mg_100g: number;
          is_liquid: boolean;
          checked: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          shopping_list_id: string;
          store_product_id?: string | null;
          product_name: string;
          store_chain: string;
          brand?: string | null;
          package_label?: string | null;
          package_weight_g: number;
          units: number;
          estimated_price_mxn: number;
          product_url?: string | null;
          image_url?: string | null;
          calories_100g: number;
          protein_100g: number;
          carbs_100g: number;
          sugars_100g?: number;
          fat_100g: number;
          sat_fat_100g?: number;
          fiber_100g?: number;
          sodium_mg_100g?: number;
          is_liquid?: boolean;
          checked?: boolean;
        };
        Update: {
          units?: number;
          checked?: boolean;
        };
        Relationships: [];
      };
      saved_recipes: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          prep_time_min: number;
          difficulty: string;
          servings: number;
          ingredients_used: Json;
          steps: Json;
          calories_per_serving: number;
          protein_per_serving: number;
          carbs_per_serving: number;
          fat_per_serving: number;
          fiber_per_serving: number;
          sodium_mg_per_serving: number;
          goal_alignment: string | null;
          client_mutation_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          prep_time_min?: number;
          difficulty?: string;
          servings?: number;
          ingredients_used: Json;
          steps: Json;
          calories_per_serving: number;
          protein_per_serving: number;
          carbs_per_serving: number;
          fat_per_serving: number;
          fiber_per_serving?: number;
          sodium_mg_per_serving?: number;
          goal_alignment?: string | null;
          client_mutation_id?: string | null;
        };
        Update: {
          title?: string;
          description?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      meal_type: MealType;
    };
  };
}
