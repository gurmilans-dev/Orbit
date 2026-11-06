import { expect, it } from 'vitest';
import { ApiError } from '../sync/api';
import { notificationErrorText } from './error-feedback';
import { notificationMessages } from './messages';

it.each(['en', 'it'] as const)(
  'provider authentication failure and expired subscription have distinct translated recovery (%s)',
  (language) => {
    const messages = notificationMessages[language].error;
    const auth = notificationErrorText(
      new ApiError('push_auth_failed', 502),
      messages,
    );
    const expired = notificationErrorText(
      new ApiError('push_subscription_expired', 409),
      messages,
    );
    expect(auth).toContain('401/403');
    expect(auth).not.toBe(expired);
    expect(expired).toContain(
      language === 'it' ? 'riattivale' : 'enable them again',
    );
    expect(
      notificationErrorText(
        new ApiError('unknown_provider_code', 500),
        messages,
      ),
    ).toBe(messages.unknown);
    expect(
      notificationErrorText(new Error('private raw response'), messages),
    ).not.toContain('private raw response');
  },
);
