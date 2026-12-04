import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export function syntheticIcsEvent(
  title = 'Synthetic Teams interview',
  uid = 'synthetic-ics@example.test',
) {
  return `BEGIN:VEVENT\r\nUID:${uid}\r\nSUMMARY:${title}\r\nDTSTART;TZID=Europe/Rome:20261202T150000\r\nDTEND;TZID=Europe/Rome:20261202T160000\r\nLOCATION:Synthetic Hall 17\r\nDESCRIPTION:Synthetic invitation\\nhttps://teams.microsoft.com/l/meetup-join/synthetic\\n<img src="https://example.test/track">\r\nORGANIZER;CN="Synthetic Organizer":mailto:organizer@example.test\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Synthetic alert\r\nTRIGGER:-PT15M\r\nEND:VALARM\r\nEND:VEVENT`;
}
export function syntheticIcs(events = syntheticIcsEvent()) {
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Orbit//Synthetic tests//EN\r\nMETHOD:REQUEST\r\n${events}\r\nEND:VCALENDAR`;
}
export async function openIcsImport(
  page: Page,
  source = syntheticIcs(),
  italian = false,
) {
  await page
    .getByRole('button', {
      name: italian ? 'Importa .ics' : 'Import .ics',
      exact: true,
    })
    .click();
  const dialog = page.getByRole('dialog', {
    name: italian ? 'Importa appuntamenti' : 'Import appointments',
    exact: true,
  });
  await dialog
    .getByLabel(italian ? 'File calendario (.ics)' : 'Calendar file (.ics)', {
      exact: false,
    })
    .setInputFiles({
      name: 'synthetic-invitation.ics',
      mimeType: 'text/calendar',
      buffer: Buffer.from(source),
    });
  await expect(
    dialog.getByRole('heading', {
      name: italian ? 'Anteprima' : 'Preview',
      exact: true,
    }),
  ).toBeVisible();
  return dialog;
}
