import { idbGet, idbSet } from '../offline/indexedDb';

export type FitLifeNotificationPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export interface NotificationCapabilities {
  supported: boolean;
  serviceWorkerSupported: boolean;
  permission: FitLifeNotificationPermission;
}

export interface FitLifeNotificationPayload {
  title: string;
  body: string;
  tag?: string;
  url?: string;
  vibrate?: number[];
}

export interface ReminderRule {
  id: string;
  label: string;
  description: string;
  timeHHMM: string; // "08:30"
  enabled: boolean;
  targetUrl: string;
  lastTriggeredDate?: string; // "YYYY-MM-DD"
}

export interface NotificationHistoryEntry {
  id: string;
  title: string;
  body: string;
  url: string;
  channel: 'service_worker' | 'window_notification' | 'in_app_fallback';
  sentAt: string;
}

const REMINDERS_STORAGE_KEY = 'fitlife_notification_reminders_v1';
const HISTORY_IDB_KEY = 'notification_history_v1';

export const DEFAULT_REMINDER_RULES: ReminderRule[] = [
  {
    id: 'breakfast',
    label: 'Desayuno y apertura de macros',
    description: 'Recuerda registrar tu primera comida con proteína suficiente.',
    timeHHMM: '08:30',
    enabled: true,
    targetUrl: '/app/resumen',
  },
  {
    id: 'hydration',
    label: 'Pausa de hidratación',
    description: 'Toma 500 ml de agua antes de tu comida principal para mejorar saciedad.',
    timeHHMM: '13:00',
    enabled: true,
    targetUrl: '/app/score',
  },
  {
    id: 'pantry-check',
    label: 'Revisión de despensa y cena sana',
    description: 'Genera una receta equilibrada con los alimentos que ya tienes en casa.',
    timeHHMM: '19:30',
    enabled: false,
    targetUrl: '/app/recetas',
  },
];

export function getNotificationCapabilities(): NotificationCapabilities {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const serviceWorkerSupported =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

  if (!supported) {
    return { supported: false, serviceWorkerSupported, permission: 'unsupported' };
  }

  return {
    supported: true,
    serviceWorkerSupported,
    permission: Notification.permission,
  };
}

export async function requestFitLifeNotificationPermission(): Promise<FitLifeNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  const result = await Notification.requestPermission();
  return result;
}

async function appendNotificationHistory(entry: NotificationHistoryEntry): Promise<void> {
  const existing = (await idbGet<NotificationHistoryEntry[]>(HISTORY_IDB_KEY)) ?? [];
  const next = [entry, ...existing].slice(0, 20);
  await idbSet(HISTORY_IDB_KEY, next);
}

export async function getNotificationHistory(): Promise<NotificationHistoryEntry[]> {
  return (await idbGet<NotificationHistoryEntry[]>(HISTORY_IDB_KEY)) ?? [];
}

async function getReadyServiceWorkerWithTimeout(
  timeoutMs = 1500
): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (!existing) return null;
    const readyPromise = navigator.serviceWorker.ready;
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), timeoutMs)
    );
    return await Promise.race([readyPromise, timeoutPromise]);
  } catch {
    return null;
  }
}

export async function sendFitLifeNotification(
  payload: FitLifeNotificationPayload
): Promise<{ ok: boolean; channel: NotificationHistoryEntry['channel']; reason?: string }> {
  const caps = getNotificationCapabilities();
  const targetUrl = payload.url || '/app/resumen';
  const entryBase = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: payload.title,
    body: payload.body,
    url: targetUrl,
    sentAt: new Date().toISOString(),
  };

  if (!caps.supported) {
    await appendNotificationHistory({ ...entryBase, channel: 'in_app_fallback' });
    return {
      ok: false,
      channel: 'in_app_fallback',
      reason: 'Este navegador no soporta la API Web Notifications.',
    };
  }

  if (caps.permission !== 'granted') {
    return {
      ok: false,
      channel: 'in_app_fallback',
      reason: 'Permiso de notificaciones pendiente o denegado por el usuario.',
    };
  }

  const swReg = await getReadyServiceWorkerWithTimeout();
  if (swReg && typeof swReg.showNotification === 'function') {
    const options: NotificationOptions & { vibrate?: number[] } = {
      body: payload.body,
      icon: '/icon-192x192.png',
      badge: '/icon-192x192.png',
      tag: payload.tag || 'fitlife-alert',
      vibrate: payload.vibrate ?? [100, 50, 100],
      data: { url: targetUrl },
    };
    await swReg.showNotification(payload.title, options);
    await appendNotificationHistory({ ...entryBase, channel: 'service_worker' });
    return { ok: true, channel: 'service_worker' };
  }

  new Notification(payload.title, {
    body: payload.body,
    icon: '/icon-192x192.png',
    tag: payload.tag || 'fitlife-alert',
    data: { url: targetUrl },
  });
  await appendNotificationHistory({ ...entryBase, channel: 'window_notification' });
  return { ok: true, channel: 'window_notification' };
}

export async function notifySyncCompleted(syncedCount: number): Promise<void> {
  if (syncedCount <= 0) return;
  const caps = getNotificationCapabilities();
  if (!caps.supported || caps.permission !== 'granted') return;
  await sendFitLifeNotification({
    title: 'FitLife+ Sincronizado',
    body: `Se ${syncedCount === 1 ? 'sincronizó 1 cambio guardado offline' : `sincronizaron ${syncedCount} cambios guardados offline`} con tu cuenta en la nube.`,
    tag: 'fitlife-offline-sync',
    url: '/app/resumen',
  });
}

export function loadReminderRules(): ReminderRule[] {
  if (typeof window === 'undefined') return DEFAULT_REMINDER_RULES;
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDER_RULES;
    const parsed = JSON.parse(raw) as ReminderRule[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_REMINDER_RULES;
  } catch {
    return DEFAULT_REMINDER_RULES;
  }
}

export function saveReminderRules(rules: ReminderRule[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // ignore quota error
  }
}

export function getLocalDateKey(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalHHMM(now: Date): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function findDueReminders(rules: ReminderRule[], now: Date): ReminderRule[] {
  const today = getLocalDateKey(now);
  const currentHHMM = getLocalHHMM(now);

  return rules.filter((r) => {
    if (!r.enabled) return false;
    if (r.lastTriggeredDate === today) return false;
    return r.timeHHMM === currentHHMM;
  });
}

export async function checkAndTriggerDueReminders(now = new Date()): Promise<number> {
  const caps = getNotificationCapabilities();
  if (!caps.supported || caps.permission !== 'granted') return 0;

  const rules = loadReminderRules();
  const due = findDueReminders(rules, now);
  if (due.length === 0) return 0;

  const today = getLocalDateKey(now);
  for (const rule of due) {
    await sendFitLifeNotification({
      title: `FitLife+ · ${rule.label}`,
      body: rule.description,
      tag: `fitlife-reminder-${rule.id}`,
      url: rule.targetUrl,
    });
  }

  const dueIds = new Set(due.map((d) => d.id));
  const updated = rules.map((r) =>
    dueIds.has(r.id) ? { ...r, lastTriggeredDate: today } : r
  );
  saveReminderRules(updated);
  return due.length;
}
