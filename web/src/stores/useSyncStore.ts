import { create } from 'zustand';
import {
  drainOfflineQueue,
  enqueueOfflineMutation,
  getOfflineQueue,
  type OfflineMutation,
} from '../offline/syncQueue';

interface SyncState {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  setOnline: (online: boolean) => void;
  refreshPendingCount: () => Promise<void>;
  enqueue: (m: Omit<OfflineMutation, 'createdAt' | 'retries'>) => Promise<void>;
  syncNow: (executor: (m: OfflineMutation) => Promise<void>) => Promise<number>;
}

export const useSyncStore = create<SyncState>((set, get) => ({
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  pendingCount: 0,
  isSyncing: false,
  lastSyncedAt: null,

  setOnline: (online) => set({ isOnline: online }),

  refreshPendingCount: async () => {
    const queue = await getOfflineQueue();
    set({ pendingCount: queue.length });
  },

  enqueue: async (mutation) => {
    const updated = await enqueueOfflineMutation(mutation);
    set({ pendingCount: updated.length });
  },

  syncNow: async (executor) => {
    if (get().isSyncing || !get().isOnline) return 0;
    set({ isSyncing: true });
    try {
      const { synced, remaining } = await drainOfflineQueue(executor);
      set({
        pendingCount: remaining.length,
        lastSyncedAt: synced > 0 ? new Date().toISOString() : get().lastSyncedAt,
      });
      return synced;
    } finally {
      set({ isSyncing: false });
    }
  },
}));
