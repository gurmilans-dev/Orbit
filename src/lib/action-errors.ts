import { ZodError } from 'zod';
import { PersistenceError } from '../db/storage-errors';
import { translateMessage } from '../i18n/errors';

export class ActionError extends Error {}

/** A user-facing message for a failed action, in the active interface language. */
export function actionErrorMessage(error: unknown): string {
  if (error instanceof ZodError)
    return translateMessage(
      error.issues[0]?.message ?? 'Check the form values.',
    );
  if (error instanceof PersistenceError || error instanceof ActionError)
    return translateMessage(error.message);
  return translateMessage(
    'The action could not be completed. Please try again.',
  );
}
