/**
 * Formats a Date object as YYYY-MM-DD without UTC timezone drift.
 */
export function formatDateToISOString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const formatDateToISO = formatDateToISOString;

export function parseISODate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function getTodayDateString(): string {
  return formatDateToISOString(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return formatDateToISOString(date);
}

export function isToday(dateStr: string): boolean {
  return dateStr === getTodayDateString();
}

export function formatDisplayDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  if (isToday(dateStr)) {
    return 'Hoy';
  }

  const yesterday = addDays(getTodayDateString(), -1);
  if (dateStr === yesterday) {
    return 'Ayer';
  }

  const tomorrow = addDays(getTodayDateString(), 1);
  if (dateStr === tomorrow) {
    return 'Mañana';
  }

  const options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  };
  return date.toLocaleDateString('es-ES', options);
}
