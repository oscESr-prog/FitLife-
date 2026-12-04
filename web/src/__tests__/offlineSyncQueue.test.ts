import { beforeEach, describe, expect, it } from 'vitest';
import { idbDelete, idbGet, idbSet } from '../offline/indexedDb';
import {
  createMutationId,
  drainOfflineQueue,
  enqueueOfflineMutation,
  getOfflineQueue,
  removeOfflineMutation,
} from '../offline/syncQueue';

describe('Offline IndexedDB Storage & Idempotent Sync Queue', () => {
  beforeEach(async () => {
    await idbDelete('offline_sync_queue');
    await idbDelete('test_cache_key');
  });

  it('persists, reads, and deletes cached objects cleanly', async () => {
    await idbSet('test_cache_key', { count: 42, label: 'FitLife+' });
    const value = await idbGet<{ count: number; label: string }>('test_cache_key');
    expect(value).toEqual({ count: 42, label: 'FitLife+' });

    await idbDelete('test_cache_key');
    expect(await idbGet('test_cache_key')).toBeNull();
  });

  it('enqueues mutations idempotently by client_mutation_id and supports removal', async () => {
    const id = createMutationId('pantry');
    await enqueueOfflineMutation({
      id,
      type: 'pantry_upsert',
      userId: 'user-1',
      payload: { name: 'Pechuga de pollo' },
    });
    // Re-enqueuing same id must not duplicate
    const afterDup = await enqueueOfflineMutation({
      id,
      type: 'pantry_upsert',
      userId: 'user-1',
      payload: { name: 'Pechuga de pollo' },
    });
    expect(afterDup).toHaveLength(1);
    expect(afterDup[0].retries).toBe(0);

    await removeOfflineMutation(id);
    expect(await getOfflineQueue()).toHaveLength(0);
  });

  it('drains successful mutations and increments retries on failed ones', async () => {
    await enqueueOfflineMutation({
      id: 'mut-ok',
      type: 'weight_log',
      userId: 'user-1',
      payload: { weightKg: 75.4 },
    });
    await enqueueOfflineMutation({
      id: 'mut-fail',
      type: 'pantry_upsert',
      userId: 'user-1',
      payload: { name: 'Aguacate Hass' },
    });

    const result = await drainOfflineQueue(async (mut) => {
      if (mut.id === 'mut-fail') {
        throw new Error('Network offline');
      }
    });

    expect(result.synced).toBe(1);
    expect(result.remaining).toHaveLength(1);
    expect(result.remaining[0].id).toBe('mut-fail');
    expect(result.remaining[0].retries).toBe(1);
    expect(result.remaining[0].lastError).toBe('Network offline');

    const persisted = await getOfflineQueue();
    expect(persisted).toHaveLength(1);
    expect(persisted[0].id).toBe('mut-fail');
  });
});
