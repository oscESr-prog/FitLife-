import { idbGet, idbSet } from './indexedDb';

export type OfflineMutationType =
  | 'pantry_upsert'
  | 'pantry_status'
  | 'pantry_delete'
  | 'weight_log'
  | 'shopping_list_save'
  | 'recipe_save'
  | 'meal_item_log';

export interface OfflineMutation {
  id: string; // client_mutation_id idempotente
  type: OfflineMutationType;
  userId: string;
  payload: Record<string, unknown>;
  createdAt: string;
  retries: number;
  lastError?: string;
}

const QUEUE_KEY = 'offline_sync_queue';

export function createMutationId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export async function getOfflineQueue(): Promise<OfflineMutation[]> {
  const list = await idbGet<OfflineMutation[]>(QUEUE_KEY);
  return Array.isArray(list) ? list : [];
}

export async function enqueueOfflineMutation(
  mutation: Omit<OfflineMutation, 'createdAt' | 'retries'>
): Promise<OfflineMutation[]> {
  const current = await getOfflineQueue();
  if (current.some((m) => m.id === mutation.id)) {
    return current;
  }
  const next: OfflineMutation[] = [
    ...current,
    {
      ...mutation,
      createdAt: new Date().toISOString(),
      retries: 0,
    },
  ];
  await idbSet(QUEUE_KEY, next);
  return next;
}

export async function removeOfflineMutation(id: string): Promise<OfflineMutation[]> {
  const current = await getOfflineQueue();
  const next = current.filter((m) => m.id !== id);
  await idbSet(QUEUE_KEY, next);
  return next;
}

export async function drainOfflineQueue(
  executor: (mutation: OfflineMutation) => Promise<void>
): Promise<{ synced: number; remaining: OfflineMutation[] }> {
  const queue = await getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: [] };

  let synced = 0;
  const remaining: OfflineMutation[] = [];

  for (const item of queue) {
    try {
      await executor(item);
      synced += 1;
    } catch (err) {
      const nextRetries = item.retries + 1;
      if (nextRetries <= 5) {
        remaining.push({
          ...item,
          retries: nextRetries,
          lastError: err instanceof Error ? err.message : 'Error de red',
        });
      }
    }
  }

  await idbSet(QUEUE_KEY, remaining);
  return { synced, remaining };
}
