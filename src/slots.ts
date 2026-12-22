export type CalendarDate = string;

export const windows = ['morning', 'evening'] as const;
export type SlotWindow = (typeof windows)[number];

export interface Slot {
  date: CalendarDate;
  window: SlotWindow;
}

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function isSunday(date: CalendarDate): boolean {
  return new Date(date).getUTCDay() === 0;
}

export function dayLabel(date: CalendarDate): string {
  return new Date(date).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export class SlotPlanner {
  #capacity: number;
  #holidays: ReadonlySet<CalendarDate>;
  #booked = new Map<string, number>();

  constructor(capacity: number, holidays: readonly CalendarDate[] = []) {
    this.#capacity = capacity;
    this.#holidays = new Set(holidays);
  }

  isDeliveryDay(date: CalendarDate): boolean {
    return !isSunday(date) && !this.#holidays.has(date);
  }

  upcoming(from: CalendarDate, days: number): Slot[] {
    const slots: Slot[] = [];
    let date = from;
    for (let found = 0; found < days; ) {
      date = addDays(date, 1);
      if (!this.isDeliveryDay(date)) continue;
      found += 1;
      slots.push(...this.#openSlots(date));
    }
    return slots;
  }

  book({ date, window }: Slot): boolean {
    if (!this.isDeliveryDay(date) || !this.#hasRoom(date, window)) return false;
    this.#booked.set(`${date}/${window}`, this.#count(date, window) + 1);
    return true;
  }

  #openSlots(date: CalendarDate): Slot[] {
    return windows
      .filter((window) => this.#hasRoom(date, window))
      .map((window) => ({ date, window }));
  }

  #count(date: CalendarDate, window: SlotWindow): number {
    return this.#booked.get(`${date}/${window}`) ?? 0;
  }

  #hasRoom(date: CalendarDate, window: SlotWindow): boolean {
    return this.#count(date, window) < this.#capacity;
  }
}
