import { beforeEach, describe, expect, it } from 'vitest';
import { idbDelete } from '../offline/indexedDb';
import {
  DEFAULT_REMINDER_RULES,
  findDueReminders,
  getLocalDateKey,
  getLocalHHMM,
  getNotificationCapabilities,
  getNotificationHistory,
  sendFitLifeNotification,
} from '../services/notificationService';

describe('PWA Notification Service & Reminder Scheduler', () => {
  beforeEach(async () => {
    await idbDelete('notification_history_v1');
  });

  it('detects unsupported notification environment safely in Node/Vitest', () => {
    const caps = getNotificationCapabilities();
    expect(caps.supported).toBe(false);
    expect(caps.permission).toBe('unsupported');
  });

  it('identifies due reminders matching local HH:MM and skips already triggered ones', () => {
    const now = new Date(2026, 11, 4, 8, 30, 0); // 08:30 local
    expect(getLocalHHMM(now)).toBe('08:30');
    const today = getLocalDateKey(now);

    const due = findDueReminders(DEFAULT_REMINDER_RULES, now);
    expect(due.map((r) => r.id)).toEqual(['breakfast']);

    const alreadySent = DEFAULT_REMINDER_RULES.map((r) =>
      r.id === 'breakfast' ? { ...r, lastTriggeredDate: today } : r
    );
    expect(findDueReminders(alreadySent, now)).toHaveLength(0);
  });

  it('records fallback history entry in IndexedDB when Notification API is unavailable', async () => {
    const result = await sendFitLifeNotification({
      title: 'FitLife+ Alerta',
      body: 'Prueba de notificación local',
      url: '/app/resumen',
    });

    expect(result.ok).toBe(false);
    expect(result.channel).toBe('in_app_fallback');

    const history = await getNotificationHistory();
    expect(history).toHaveLength(1);
    expect(history[0].title).toBe('FitLife+ Alerta');
    expect(history[0].url).toBe('/app/resumen');
  });
});
