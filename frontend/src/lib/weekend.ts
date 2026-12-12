import type { EventItem } from '../api/types';
import { localDayKey } from './format';

/**
 * The weekend people mean by "this weekend", as local YYYY-MM-DD dates:
 * the coming Saturday and Sunday, or the current one if it is already the weekend.
 */
export function weekendRange(now: Date): { from: string; to: string } {
  const day = now.getDay(); // 0 Sunday … 6 Saturday
  const toSaturday = day === 0 ? -1 : 6 - day;
  const saturday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + toSaturday, 12);
  const sunday = new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate() + 1, 12);
  return { from: localDayKey(saturday.toISOString()), to: localDayKey(sunday.toISOString()) };
}

export function isThisWeekend(event: Pick<EventItem, 'startsAt'>, now: Date): boolean {
  const { from, to } = weekendRange(now);
  const key = localDayKey(event.startsAt);
  return key >= from && key <= to;
}
