import { ApiError } from '../sync/api';

export function notificationErrorText(
  error: unknown,
  messages: Record<string, string>,
): string {
  const code =
    error instanceof ApiError
      ? error.code
      : error instanceof Error && error.name === 'NotAllowedError'
        ? 'push_permission_denied'
        : error instanceof Error && error.name === 'InvalidStateError'
          ? 'push_subscription_expired'
          : error instanceof TypeError
            ? 'connection_failed'
            : 'unknown';
  return messages[code] ?? messages.unknown ?? '';
}
