import { dayKey, dayLabel, timeOfDay } from '../notifications/notificationModel';

/** "Today, 14:32", "Yesterday, 09:05" or "Tue 8 Dec, 14:32": when something happened, in the phone's own time zone. */
export const whenText = (time: number, now: number): string => `${dayLabel(time, now)}, ${timeOfDay(time)}`;

export interface DayOf<T> {
  key: string;
  label: string;
  items: T[];
}

/** Groups items already sorted oldest first into local days, keeping their order. One pass. */
export function groupMessagesByDay<T extends { createdAt: number }>(items: readonly T[], now: number): DayOf<T>[] {
  const days: DayOf<T>[] = [];
  for (const item of items) {
    const key = dayKey(item.createdAt);
    const last = days[days.length - 1];
    if (last && last.key === key) last.items.push(item);
    else days.push({ key, label: dayLabel(item.createdAt, now), items: [item] });
  }
  return days;
}

export { timeOfDay };
