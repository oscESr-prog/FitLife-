import { create } from 'zustand';

export type StoredScheme = 'light' | 'dark' | null;
export type ResolvedScheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

function getSystemScheme(): ResolvedScheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredScheme(): StoredScheme {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function syncMetaTag(stored: StoredScheme) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = stored ?? 'light dark';
  }
  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) {
    const resolved = stored ?? getSystemScheme();
    themeMeta.content = resolved === 'dark' ? '#000000' : '#ffffff';
  }
}

interface ThemeState {
  stored: StoredScheme;
  system: ResolvedScheme;
  resolved: ResolvedScheme;
  toggle: () => void;
  initListeners: () => () => void;
}

const initialStored = readStoredScheme();
const initialSystem = getSystemScheme();

export const useThemeStore = create<ThemeState>((set, get) => ({
  stored: initialStored,
  system: initialSystem,
  resolved: initialStored ?? initialSystem,

  toggle: () => {
    const { resolved, system } = get();
    const target: ResolvedScheme = resolved === 'dark' ? 'light' : 'dark';
    // Two-state toggle logic: if target matches current system preference, clear stored override
    // so the site follows the OS again; otherwise pin the literal opposite.
    const nextStored: StoredScheme = target === system ? null : target;
    try {
      if (nextStored === null) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, nextStored);
      }
    } catch {
      // Storage blocked; still apply in-memory & meta tag
    }
    syncMetaTag(nextStored);
    set({ stored: nextStored, resolved: target });
  },

  initListeners: () => {
    syncMetaTag(get().stored);
    if (typeof window === 'undefined') return () => {};

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      const nextSystem: ResolvedScheme = e.matches ? 'dark' : 'light';
      // IMPORTANT: Never delete stored override retroactively when OS switches to match it
      const currentStored = get().stored;
      syncMetaTag(currentStored);
      set({ system: nextSystem, resolved: currentStored ?? nextSystem });
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const nextStored = readStoredScheme();
      syncMetaTag(nextStored);
      set({ stored: nextStored, resolved: nextStored ?? get().system });
    };

    mq.addEventListener('change', handleMediaChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      mq.removeEventListener('change', handleMediaChange);
      window.removeEventListener('storage', handleStorage);
    };
  },
}));
