import { dateLocale } from '../i18n/active';
/** A civil day is never stored as a timestamp. Validate before comparing strings. */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  return (
    year >= 1 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

export function daysInMonth(year: number, month: number): number {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return (
    [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0
  );
}

function joinDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** ISO weekday (Monday 1 … Sunday 7), using Gregorian civil components only. */
export function isoWeekday(value: string): number {
  if (!isCalendarDate(value)) throw new RangeError('Invalid calendar date');
  let year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const offsets = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  if (month < 3) year -= 1;
  const sundayBased =
    (year +
      Math.floor(year / 4) -
      Math.floor(year / 100) +
      Math.floor(year / 400) +
      (offsets[month - 1] ?? 0) +
      Number(value.slice(8, 10))) %
    7;
  return sundayBased || 7;
}

export function startOfWeek(value: string): string {
  return addCalendarDays(value, 1 - isoWeekday(value));
}

export function localDay(now: Date = new Date()): string {
  if (!Number.isFinite(now.getTime())) throw new RangeError('Invalid instant');
  const value = joinDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
  if (!isCalendarDate(value))
    throw new RangeError('Date is outside the supported calendar');
  return value;
}

/** Calendar arithmetic, independent of UTC offsets and 23/25-hour days. */
export function addCalendarDays(value: string, amount: number): string {
  if (!isCalendarDate(value) || !Number.isSafeInteger(amount)) {
    throw new RangeError(
      'Expected a valid calendar date and a whole number of days',
    );
  }
  let year = Number(value.slice(0, 4));
  let month = Number(value.slice(5, 7));
  let day = Number(value.slice(8, 10)) + amount;
  while (day > daysInMonth(year, month)) {
    day -= daysInMonth(year, month);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
    if (year > 9999)
      throw new RangeError('Date is outside the supported calendar');
  }
  while (day < 1) {
    month -= 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
    if (year < 1)
      throw new RangeError('Date is outside the supported calendar');
    day += daysInMonth(year, month);
  }
  return joinDate(year, month, day);
}

export function formatCalendarRange(start: string, end: string): string {
  return `${formatCalendarDate(start, {
    day: 'numeric',
    month: 'short',
    year: start.slice(0, 4) === end.slice(0, 4) ? undefined : 'numeric',
  })} – ${formatCalendarDate(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export function formatCalendarDate(
  value: string,
  options: Pick<
    Intl.DateTimeFormatOptions,
    'weekday' | 'year' | 'month' | 'day'
  >,
  locale = dateLocale(),
): string {
  if (!isCalendarDate(value)) throw new RangeError('Invalid calendar date');
  // UTC is only a stable formatting anchor: a civil day need not exist in the local timezone.
  const date = new Date(0);
  date.setUTCFullYear(
    Number(value.slice(0, 4)),
    Number(value.slice(5, 7)) - 1,
    Number(value.slice(8, 10)),
  );
  date.setUTCHours(12, 0, 0, 0);
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: 'UTC',
  }).format(date);
}
