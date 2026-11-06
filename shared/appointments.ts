import { z } from 'zod';
import { maxReminderMinutes } from './reminders';

export const appointmentUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return (
        ['http:', 'https:'].includes(url.protocol) &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  }, 'Use an HTTP or HTTPS link without embedded credentials.');
const idsUnique = (items: { id: string }[]) =>
  new Set(items.map((item) => item.id)).size === items.length;
export const eventLinkSchema = z.strictObject({
  id: z.uuid(),
  label: z.string().trim().min(1).max(100),
  url: appointmentUrlSchema,
});
export const eventContactSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().max(100).optional(),
  email: z.email().max(254),
});
export const eventReminderSchema = z.strictObject({
  id: z.uuid(),
  minutesBefore: z.number().int().min(0).max(maxReminderMinutes),
});
export const appointmentExtras = {
  meetingUrl: appointmentUrlSchema.optional(),
  links: z
    .array(eventLinkSchema)
    .max(10)
    .refine(idsUnique, 'Resource identifiers must be unique.')
    .optional(),
  contacts: z
    .array(eventContactSchema)
    .max(10)
    .refine(idsUnique, 'Contact identifiers must be unique.')
    .optional(),
  reminders: z
    .array(eventReminderSchema)
    .max(3)
    .refine(idsUnique, 'Reminder identifiers must be unique.')
    .refine(
      (items) =>
        new Set(items.map((item) => item.minutesBefore)).size === items.length,
      'Choose different reminder times.',
    )
    .optional(),
};
export type EventLink = z.infer<typeof eventLinkSchema>;
export type EventContact = z.infer<typeof eventContactSchema>;
export type EventReminder = z.infer<typeof eventReminderSchema>;
export function contactMailto(email: string, title: string): string {
  return `mailto:${encodeURIComponent(z.email().parse(email))}?subject=${encodeURIComponent(title)}`;
}
