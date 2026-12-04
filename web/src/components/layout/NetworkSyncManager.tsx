import React, { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CloudOff, RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { isSupabaseConfigured, supabase } from '../../api/supabaseClient';
import { useSyncStore } from '../../stores/useSyncStore';
import { useAuthStore } from '../../stores/useAuthStore';
import type { OfflineMutation } from '../../offline/syncQueue';
import type { Json, MealType, PantrySource, PantryStatus } from '../../api/database.types';
import {
  checkAndTriggerDueReminders,
  notifySyncCompleted,
} from '../../services/notificationService';

async function executeOfflineMutation(m: OfflineMutation): Promise<void> {
  if (!isSupabaseConfigured()) return;

  switch (m.type) {
    case 'weight_log': {
      const weightKg = Number(m.payload.weightKg);
      const loggedDate = String(m.payload.loggedDate);
      await supabase.from('profiles').update({ weight_kg: weightKg }).eq('id', m.userId);
      const { error } = await supabase.from('weight_logs').upsert(
        {
          user_id: m.userId,
          weight_kg: weightKg,
          logged_date: loggedDate,
          source: 'web',
        },
        { onConflict: 'user_id,logged_date' }
      );
      if (error) throw error;
      return;
    }

    case 'pantry_upsert': {
      const { error } = await supabase.from('user_pantry_items').insert({
        user_id: m.userId,
        name: String(m.payload.name),
        brand: m.payload.brand ? String(m.payload.brand) : null,
        quantity_g: Number(m.payload.quantity_g) || 100,
        unit_label: String(m.payload.unit_label || '1 porción'),
        category: String(m.payload.category || 'General'),
        status: (m.payload.status as PantryStatus) || 'available',
        nutrition_per_100g: (m.payload.nutrition_per_100g as Json) || {},
        source: (m.payload.source as PantrySource) || 'manual',
        client_mutation_id: m.id,
      });
      if (error && !error.message?.includes('duplicate key')) throw error;
      return;
    }

    case 'pantry_status': {
      const itemId = String(m.payload.itemId);
      const updates: {
        updated_at: string;
        status?: PantryStatus;
        quantity_g?: number;
      } = { updated_at: new Date().toISOString() };
      if (m.payload.status) updates.status = m.payload.status as PantryStatus;
      if (m.payload.quantity_g !== undefined) updates.quantity_g = Number(m.payload.quantity_g);
      const { error } = await supabase
        .from('user_pantry_items')
        .update(updates)
        .eq('id', itemId)
        .eq('user_id', m.userId);
      if (error) throw error;
      return;
    }

    case 'pantry_delete': {
      const itemId = String(m.payload.itemId);
      const { error } = await supabase
        .from('user_pantry_items')
        .delete()
        .eq('id', itemId)
        .eq('user_id', m.userId);
      if (error) throw error;
      return;
    }

    case 'shopping_list_save': {
      const items = Array.isArray(m.payload.items)
        ? (m.payload.items as Record<string, unknown>[])
        : [];
      const { data: listRow, error: listErr } = await supabase
        .from('shopping_lists')
        .insert({
          user_id: m.userId,
          name: String(m.payload.name || 'Mi Lista FitLife+'),
          store_chain: String(m.payload.storeChain || 'mixto'),
          total_estimated_mxn: Number(m.payload.totalMxn) || 0,
          client_mutation_id: m.id,
        })
        .select('id')
        .single();

      if (listErr) {
        if (listErr.message?.includes('duplicate key')) return;
        throw listErr;
      }

      if (listRow && items.length > 0) {
        const { error: itemsErr } = await supabase.from('shopping_list_items').insert(
          items.map((it) => ({
            shopping_list_id: listRow.id,
            store_product_id: it.productId ? String(it.productId) : null,
            product_name: String(it.name || 'Alimento'),
            store_chain: String(it.storeChain || 'walmart'),
            brand: it.brand ? String(it.brand) : null,
            package_label: it.packageLabel ? String(it.packageLabel) : null,
            package_weight_g: Number(it.packageWeightG) || 100,
            units: Number(it.units) || 1,
            estimated_price_mxn: Number(it.estimatedPriceMxn) || 0,
            product_url: it.productUrl ? String(it.productUrl) : null,
            image_url: it.imageUrl ? String(it.imageUrl) : null,
            calories_100g: Number(it.calories100g) || 0,
            protein_100g: Number(it.protein100g) || 0,
            carbs_100g: Number(it.carbs100g) || 0,
            sugars_100g: Number(it.sugars100g) || 0,
            fat_100g: Number(it.fat100g) || 0,
            sat_fat_100g: Number(it.satFat100g) || 0,
            fiber_100g: Number(it.fiber100g) || 0,
            sodium_mg_100g: Number(it.sodiumMg100g) || 0,
            is_liquid: Boolean(it.isLiquid),
            checked: Boolean(it.checked),
          }))
        );
        if (itemsErr) throw itemsErr;
      }
      return;
    }

    case 'recipe_save': {
      const { error } = await supabase.from('saved_recipes').insert({
        user_id: m.userId,
        title: String(m.payload.title),
        description: m.payload.description ? String(m.payload.description) : null,
        prep_time_min: Number(m.payload.prepTimeMin) || 15,
        difficulty: String(m.payload.difficulty || 'Fácil'),
        servings: Number(m.payload.servings) || 1,
        ingredients_used: (m.payload.ingredients as never) || [],
        steps: (m.payload.steps as never) || [],
        calories_per_serving: Number(m.payload.calories) || 0,
        protein_per_serving: Number(m.payload.protein) || 0,
        carbs_per_serving: Number(m.payload.carbs) || 0,
        fat_per_serving: Number(m.payload.fat) || 0,
        fiber_per_serving: Number(m.payload.fiber) || 0,
        sodium_mg_per_serving: Number(m.payload.sodiumMg) || 0,
        goal_alignment: m.payload.goalAlignment ? String(m.payload.goalAlignment) : null,
        client_mutation_id: m.id,
      });
      if (error && !error.message?.includes('duplicate key')) throw error;
      return;
    }

    case 'meal_item_log': {
      const date = String(m.payload.date);
      const mealType = (m.payload.mealType as MealType) || 'lunch';
      const { data: existingMeal } = await supabase
        .from('meals')
        .select('id')
        .eq('user_id', m.userId)
        .eq('date', date)
        .eq('type', mealType)
        .maybeSingle();

      let mealId = existingMeal?.id;
      if (!mealId) {
        const { data: created, error: createErr } = await supabase
          .from('meals')
          .insert({ user_id: m.userId, date, type: mealType })
          .select('id')
          .single();
        if (createErr || !created) throw createErr || new Error('No se pudo crear comida');
        mealId = created.id;
      }

      const { error: itemErr } = await supabase.from('meal_items').insert({
        meal_id: mealId,
        name: String(m.payload.name),
        brand: m.payload.brand ? String(m.payload.brand) : 'Receta FitLife+',
        quantity: Number(m.payload.quantity) || 100,
        calories: Number(m.payload.calories) || 0,
        protein: Number(m.payload.protein) || 0,
        carbs: Number(m.payload.carbs) || 0,
        fat: Number(m.payload.fat) || 0,
      });
      if (itemErr) throw itemErr;
      return;
    }
  }
}

/**
 * Gestor silencioso de Service Worker (sin interceptar beforeinstallprompt para que
 * el navegador gestione la instalación de forma nativa) y sincronizador offline con IndexedDB.
 */
export const NetworkSyncManager: React.FC = () => {
  const queryClient = useQueryClient();
  const isOnline = useSyncStore((s) => s.isOnline);
  const pendingCount = useSyncStore((s) => s.pendingCount);
  const isSyncing = useSyncStore((s) => s.isSyncing);
  const setOnline = useSyncStore((s) => s.setOnline);
  const refreshPendingCount = useSyncStore((s) => s.refreshPendingCount);
  const syncNow = useSyncStore((s) => s.syncNow);
  const isDemo = useAuthStore((s) => s.isDemo);
  const user = useAuthStore((s) => s.user);

  // Registro silencioso con autoUpdate (sin modales técnicos)
  useRegisterSW({
    onRegisterError(error) {
      console.warn('[FitLife+] Error registrando Service Worker:', error);
    },
  });

  useEffect(() => {
    void refreshPendingCount();

    const triggerSync = async () => {
      if (isDemo || !user || !isSupabaseConfigured()) return;
      const synced = await syncNow(executeOfflineMutation);
      if (synced > 0) {
        await queryClient.invalidateQueries();
        await notifySyncCompleted(synced);
      }
    };

    const handleOnline = () => {
      setOnline(true);
      void triggerSync();
    };
    const handleOffline = () => {
      setOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (navigator.onLine) {
      void triggerSync();
    }

    void checkAndTriggerDueReminders();
    const reminderInterval = window.setInterval(() => {
      void checkAndTriggerDueReminders();
    }, 30_000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearInterval(reminderInterval);
    };
  }, [setOnline, refreshPendingCount, syncNow, queryClient, isDemo, user]);

  if (isOnline && pendingCount === 0 && !isSyncing) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`text-xs font-semibold px-4 py-2 text-center flex items-center justify-center gap-2 ${
        !isOnline
          ? 'bg-[var(--fl-warning)] text-black'
          : 'bg-[var(--fl-surface-elevated)] border-b border-[var(--fl-border)] text-[var(--fl-text-primary)]'
      }`}
    >
      {!isOnline ? (
        <>
          <CloudOff size={15} aria-hidden="true" />
          <span>
            Sin conexión ·{' '}
            {pendingCount > 0
              ? `${pendingCount} cambio${pendingCount > 1 ? 's' : ''} guardado${pendingCount > 1 ? 's' : ''} localmente (se sincronizarán al reconectar).`
              : 'Mostrando tus datos guardados localmente.'}
          </span>
        </>
      ) : (
        <>
          <RefreshCw
            size={14}
            className={isSyncing ? 'animate-spin text-[var(--fl-carbs)]' : 'text-[var(--fl-carbs)]'}
            aria-hidden="true"
          />
          <span>
            {isSyncing
              ? 'Sincronizando cambios guardados con FitLife+...'
              : `${pendingCount} cambio${pendingCount > 1 ? 's' : ''} pendiente${pendingCount > 1 ? 's' : ''} de sincronización.`}
          </span>
        </>
      )}
    </div>
  );
};
