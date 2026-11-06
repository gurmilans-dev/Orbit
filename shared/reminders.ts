export const maxReminderMinutes = 7 * 24 * 60;
export const reminderUnitMinutes = {
  minutes: 1,
  hours: 60,
  days: 1440,
} as const;
export type ReminderUnit = keyof typeof reminderUnitMinutes;

/** Days are elapsed 24-hour offsets, including across DST, as in existing reminders. */
export function reminderMinutes(quantity: string, unit: ReminderUnit): number {
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(quantity.trim())) return NaN;
  const minutes = Number(quantity) * reminderUnitMinutes[unit];
  const rounded = Math.round(minutes);
  return Number.isFinite(minutes) &&
    minutes > 0 &&
    minutes <= maxReminderMinutes &&
    rounded > 0 &&
    Math.abs(minutes - rounded) < 1e-8
    ? rounded
    : NaN;
}

/** Use whole days/hours when possible; legacy offsets retain their exact minutes. */
export function reminderQuantity(minutes: number): {
  quantity: string;
  unit: ReminderUnit;
} {
  if (!Number.isInteger(minutes) || minutes <= 0)
    return { quantity: '', unit: 'minutes' };
  const unit =
    minutes % 1440 === 0 ? 'days' : minutes % 60 === 0 ? 'hours' : 'minutes';
  return { quantity: String(minutes / reminderUnitMinutes[unit]), unit };
}
