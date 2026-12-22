import { describe, expect, it } from 'vitest';
import { addDays, dayLabel, isCalendarDate, isSunday, SlotPlanner } from '../src/slots.ts';

describe('delivery slots', () => {
  it('rolls over the end of a year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('knows a Sunday', () => {
    expect(isSunday('2026-12-27')).toBe(true);
    expect(isSunday('2026-12-28')).toBe(false);
  });

  it('rejects dates that do not exist', () => {
    expect(isCalendarDate('2027-02-29')).toBe(false);
    expect(isCalendarDate('2028-02-29')).toBe(true);
    expect(isCalendarDate('tomorrow')).toBe(false);
  });

  it('skips Sundays and holidays', () => {
    const planner = new SlotPlanner(1, ['2026-12-28']);
    const dates = planner.upcoming('2026-12-26', 2).map((slot) => slot.date);
    expect(dates).toEqual(['2026-12-29', '2026-12-29', '2026-12-30', '2026-12-30']);
  });

  it('stops booking a full window', () => {
    const planner = new SlotPlanner(1);
    const slot = { date: '2026-12-28', window: 'morning' } as const;
    expect(planner.book(slot)).toBe(true);
    expect(planner.book(slot)).toBe(false);
  });

  it('leaves a full window out of the list', () => {
    const planner = new SlotPlanner(1);
    planner.book({ date: '2026-12-29', window: 'morning' });
    expect(planner.upcoming('2026-12-28', 1)).toEqual([{ date: '2026-12-29', window: 'evening' }]);
  });

  it('labels a delivery day for the customer', () => {
    expect(dayLabel('2026-12-28')).toBe('Mon, 28 Dec');
  });
});
