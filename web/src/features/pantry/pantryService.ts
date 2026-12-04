import type { PantrySource, PantryStatus } from '../../api/database.types';
import { isSupabaseConfigured, supabase } from '../../api/supabaseClient';
import { idbGet, idbSet } from '../../offline/indexedDb';
import { createMutationId } from '../../offline/syncQueue';
import { useSyncStore } from '../../stores/useSyncStore';

export interface PantryNutrition {
  calories?: number;
  protein?: number;
  carbs?: number;
  sugars?: number;
  fat?: number;
  satFat?: number;
  fiber?: number;
  sodiumMg?: number;
}

export interface UserPantryItem {
  id: string;
  user_id: string;
  name: string;
  brand: string | null;
  quantity_g: number;
  unit_label: string;
  category: string;
  status: PantryStatus;
  nutrition_per_100g: PantryNutrition;
  source: PantrySource;
  updated_at: string;
}

export interface AddPantryInput {
  name: string;
  brand?: string | null;
  quantity_g: number;
  unit_label: string;
  category: string;
  status?: PantryStatus;
  nutrition_per_100g?: PantryNutrition;
  source?: PantrySource;
}

export interface ScannedPantryCandidate {
  name: string;
  brand?: string;
  category: string;
  quantity_g: number;
  unit_label: string;
  estimated_price_mxn?: number;
  calories_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
}

export interface PantryScanResult {
  ok: boolean;
  detectedSource?: 'fridge_photo' | 'supermarket_receipt' | 'pantry_photo';
  storeName?: string;
  items: ScannedPantryCandidate[];
  errorMessage?: string;
}

function cacheKey(userId: string) {
  return `cache_user_pantry_${userId}`;
}

export async function fetchUserPantry(
  userId: string,
  isDemo: boolean
): Promise<UserPantryItem[]> {
  const local = (await idbGet<UserPantryItem[]>(cacheKey(userId))) ?? [];

  if (isDemo || !isSupabaseConfigured()) {
    return local;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return local;
  }

  try {
    const { data, error } = await supabase
      .from('user_pantry_items')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error || !data) return local;

    const mapped: UserPantryItem[] = data.map((row) => ({
      id: row.id,
      user_id: row.user_id,
      name: row.name,
      brand: row.brand,
      quantity_g: Number(row.quantity_g),
      unit_label: row.unit_label,
      category: row.category,
      status: row.status,
      nutrition_per_100g: (row.nutrition_per_100g as PantryNutrition) || {},
      source: row.source,
      updated_at: row.updated_at,
    }));

    await idbSet(cacheKey(userId), mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function addPantryItem(
  userId: string,
  input: AddPantryInput,
  isDemo: boolean
): Promise<{ item: UserPantryItem; queuedOffline: boolean }> {
  const mutId = createMutationId('pantry');
  const now = new Date().toISOString();
  const optimisticItem: UserPantryItem = {
    id: mutId,
    user_id: userId,
    name: input.name.trim(),
    brand: input.brand ?? null,
    quantity_g: Math.max(0, Number(input.quantity_g) || 100),
    unit_label: input.unit_label.trim() || '1 porción',
    category: input.category || 'General',
    status: input.status || 'available',
    nutrition_per_100g: input.nutrition_per_100g || {},
    source: input.source || 'manual',
    updated_at: now,
  };

  // Persistir inmediatamente en caché IndexedDB
  const existing = (await idbGet<UserPantryItem[]>(cacheKey(userId))) ?? [];
  await idbSet(cacheKey(userId), [optimisticItem, ...existing]);

  if (isDemo || !isSupabaseConfigured()) {
    return { item: optimisticItem, queuedOffline: false };
  }

  const enqueue = async () => {
    await useSyncStore.getState().enqueue({
      id: mutId,
      type: 'pantry_upsert',
      userId,
      payload: {
        name: optimisticItem.name,
        brand: optimisticItem.brand,
        quantity_g: optimisticItem.quantity_g,
        unit_label: optimisticItem.unit_label,
        category: optimisticItem.category,
        status: optimisticItem.status,
        nutrition_per_100g: optimisticItem.nutrition_per_100g,
        source: optimisticItem.source,
      },
    });
    return { item: optimisticItem, queuedOffline: true };
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return enqueue();
  }

  try {
    const { data, error } = await supabase
      .from('user_pantry_items')
      .insert({
        user_id: userId,
        name: optimisticItem.name,
        brand: optimisticItem.brand,
        quantity_g: optimisticItem.quantity_g,
        unit_label: optimisticItem.unit_label,
        category: optimisticItem.category,
        status: optimisticItem.status,
        nutrition_per_100g: optimisticItem.nutrition_per_100g as never,
        source: optimisticItem.source,
        client_mutation_id: mutId,
      })
      .select('*')
      .single();

    if (error || !data) throw error || new Error('Error guardando despensa');

    const persisted: UserPantryItem = {
      ...optimisticItem,
      id: data.id,
      updated_at: data.updated_at,
    };
    const updatedList = [persisted, ...existing];
    await idbSet(cacheKey(userId), updatedList);
    return { item: persisted, queuedOffline: false };
  } catch {
    return enqueue();
  }
}

export async function updatePantryItemStatus(
  userId: string,
  itemId: string,
  status: PantryStatus,
  isDemo: boolean
): Promise<{ queuedOffline: boolean }> {
  const existing = (await idbGet<UserPantryItem[]>(cacheKey(userId))) ?? [];
  const next = existing.map((it) =>
    it.id === itemId ? { ...it, status, updated_at: new Date().toISOString() } : it
  );
  await idbSet(cacheKey(userId), next);

  if (isDemo || !isSupabaseConfigured()) return { queuedOffline: false };

  const enqueue = async () => {
    await useSyncStore.getState().enqueue({
      id: createMutationId('pantry-status'),
      type: 'pantry_status',
      userId,
      payload: { itemId, status },
    });
    return { queuedOffline: true };
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) return enqueue();

  try {
    const { error } = await supabase
      .from('user_pantry_items')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', itemId)
      .eq('user_id', userId);
    if (error) throw error;
    return { queuedOffline: false };
  } catch {
    return enqueue();
  }
}

export async function deletePantryItem(
  userId: string,
  itemId: string,
  isDemo: boolean
): Promise<{ queuedOffline: boolean }> {
  const existing = (await idbGet<UserPantryItem[]>(cacheKey(userId))) ?? [];
  await idbSet(
    cacheKey(userId),
    existing.filter((it) => it.id !== itemId)
  );

  if (isDemo || !isSupabaseConfigured()) return { queuedOffline: false };

  const enqueue = async () => {
    await useSyncStore.getState().enqueue({
      id: createMutationId('pantry-del'),
      type: 'pantry_delete',
      userId,
      payload: { itemId },
    });
    return { queuedOffline: true };
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) return enqueue();

  try {
    const { error } = await supabase
      .from('user_pantry_items')
      .delete()
      .eq('id', itemId)
      .eq('user_id', userId);
    if (error) throw error;
    return { queuedOffline: false };
  } catch {
    return enqueue();
  }
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({ base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Redimensiona/comprime fotos pesadas de cámara móvil (3–12 MB -> ~150–350 KB JPEG)
 * para evitar límites de payload en Edge Functions y acelerar Gemini Vision.
 */
async function prepareImageForVision(file: File): Promise<{ base64: string; mimeType: string }> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return fileToBase64(file);
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('No se pudo decodificar la imagen.'));
        image.src = objectUrl;
      });

      const maxDim = 1400;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return fileToBase64(file);

      ctx.drawImage(img, 0, 0, targetW, targetH);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      if (base64.length > 50) {
        return { base64, mimeType: 'image/jpeg' };
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    // fallback al archivo original
  }

  return fileToBase64(file);
}

async function extractInvokeErrorDetail(error: unknown): Promise<{ status?: number; message?: string }> {
  if (!error || typeof error !== 'object') return {};
  const errObj = error as { message?: string; context?: Response };
  const ctx = errObj.context;
  if (ctx && typeof ctx === 'object' && 'status' in ctx) {
    let message = errObj.message;
    try {
      const cloned = ctx.clone();
      const body = (await cloned.json()) as { error?: string; message?: string; code?: string };
      if (body?.error || body?.message || body?.code) {
        message = body.error || body.message || body.code;
      }
    } catch {
      // ignore non-JSON body
    }
    return { status: ctx.status, message };
  }
  return { message: errObj.message };
}

export async function scanPantryOrReceiptImage(
  file: File,
  scanMode: 'fridge' | 'receipt' | 'auto'
): Promise<PantryScanResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      items: [],
      errorMessage:
        'El Escáner IA requiere conexión a internet. Mientras tanto, puedes agregar o editar tus alimentos manualmente (se sincronizan al reconectar).',
    };
  }

  try {
    const { base64: imageBase64, mimeType } = await prepareImageForVision(file);

    // 1. Intentar Supabase Edge Function `fitlife-ai` (usa GEMINI_API_KEY guardada en Supabase Secrets)
    let edgeStatus: number | undefined;
    let edgeMessage: string | undefined;

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.functions.invoke('fitlife-ai', {
        body: {
          action: 'scan_pantry',
          imageBase64,
          mimeType,
          scanMode,
        },
      });

      if (!error && data && Array.isArray(data.items)) {
        return {
          ok: true,
          detectedSource: data.detectedSource,
          storeName: data.storeName,
          items: data.items,
        };
      }

      if (error) {
        const detail = await extractInvokeErrorDetail(error);
        edgeStatus = detail.status;
        edgeMessage = detail.message;
      }
    }

    // 2. Respaldo opcional en Vercel (/api/fitlife-ai) si GEMINI_API_KEY está configurada en Vercel
    try {
      const vercelRes = await fetch('/api/fitlife-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'scan_pantry',
          imageBase64,
          mimeType,
          scanMode,
        }),
      });
      const contentType = vercelRes.headers.get('content-type') || '';
      if (vercelRes.ok && contentType.includes('application/json')) {
        const vData = (await vercelRes.json()) as {
          detectedSource?: PantryScanResult['detectedSource'];
          storeName?: string;
          items?: ScannedPantryCandidate[];
        };
        if (Array.isArray(vData.items)) {
          return {
            ok: true,
            detectedSource: vData.detectedSource,
            storeName: vData.storeName,
            items: vData.items,
          };
        }
      } else if (!edgeStatus && contentType.includes('application/json')) {
        const errJson = (await vercelRes.json().catch(() => ({}))) as { error?: string };
        if (errJson.error && errJson.error !== 'FITLIFE_AI_NOT_CONFIGURED') {
          edgeMessage = errJson.error;
        }
      }
    } catch {
      // continuar con mensaje diagnóstico claro
    }

    if (edgeStatus === 404 || edgeMessage?.includes('NOT_FOUND') || edgeMessage?.toLowerCase().includes('failed to send')) {
      return {
        ok: false,
        items: [],
        errorMessage:
          'Ya guardaste GEMINI_API_KEY en Secrets, pero falta desplegar el código de la función "fitlife-ai" en Supabase (Edge Functions -> Functions -> Deploy a new function -> Via Editor).',
      };
    }

    if (edgeStatus === 401) {
      return {
        ok: false,
        items: [],
        errorMessage: 'Tu sesión expiró o no es válida para llamar a fitlife-ai. Vuelve a iniciar sesión.',
      };
    }

    return {
      ok: false,
      items: [],
      errorMessage: edgeMessage
        ? `Error en Escáner IA (${edgeStatus ?? 'servidor'}): ${edgeMessage}`
        : 'No se pudo contactar la función "fitlife-ai". Despliega "fitlife-ai" en Supabase Edge Functions o configura GEMINI_API_KEY en Vercel.',
    };
  } catch {
    return {
      ok: false,
      items: [],
      errorMessage:
        'Error al escanear la imagen con IA. Intenta con una foto más nítida o agrega los productos manualmente.',
    };
  }
}
