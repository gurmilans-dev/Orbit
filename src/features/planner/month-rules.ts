import {
  addCalendarDays,
  daysInMonth,
  isCalendarDate,
  isoWeekday,
} from '../../lib/dates';

export function shiftDay(date: string, amount: number): string | undefined {
  try {
    return addCalendarDays(date, amount);
  } catch {
    return undefined;
  }
}

/** Preserve the civil day number, clamping only for a shorter destination month. */
export function dateInMonth(date: string, year: number, month: number): string {
  if (
    !isCalendarDate(date) ||
    !Number.isInteger(year) ||
    year < 1 ||
    year > 9999 ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  )
    throw new RangeError('Invalid calendar month');
  const day = Math.min(Number(date.slice(8)), daysInMonth(year, month));
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function adjacentMonth(
  date: string,
  amount: -1 | 1,
): string | undefined {
  const index =
    Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1 + amount;
  try {
    return dateInMonth(date, Math.floor(index / 12), (index % 12) + 1);
  } catch {
    return undefined;
  }
}

/** Null cells only occur beyond years 1–9999; ordinary adjacent-month dates are selectable. */
export function monthDates(date: string): (string | undefined)[] {
  if (!isCalendarDate(date)) throw new RangeError('Invalid calendar date');
  const first = `${date.slice(0, 7)}-01`;
  const leading = isoWeekday(first) - 1;
  const count = daysInMonth(Number(date.slice(0, 4)), Number(date.slice(5, 7)));
  const length = Math.ceil((leading + count) / 7) * 7;
  return Array.from({ length }, (_, index) => shiftDay(first, index - leading));
}
