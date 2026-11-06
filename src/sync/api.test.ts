import { afterEach, expect, it, vi } from 'vitest';
import { ApiClient } from './api';

afterEach(() => vi.unstubAllGlobals());

it.each(['auth/register', 'notifications/test'])(
  'a %s timeout produces actionable retry feedback',
  async (path) => {
    const timeout = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal);
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener('abort', () =>
              reject(
                options.signal?.reason instanceof Error
                  ? options.signal.reason
                  : new Error('Request aborted'),
              ),
            );
          }),
      ),
    );
    const request = new ApiClient().request(path, {
      email: 'synthetic@example.test',
    });
    const assertion = expect(request).rejects.toMatchObject({
      code: 'request_timeout',
      status: 0,
    });
    timeout.abort(new DOMException('Timed out', 'TimeoutError'));
    await assertion;
  },
);

it('account switching cancellation keeps its original abort reason', async () => {
  const cancellation = new AbortController();
  const timeout = new AbortController();
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal);
  vi.stubGlobal(
    'fetch',
    vi.fn(
      (_url: string, options: RequestInit) =>
        new Promise((_resolve, reject) => {
          options.signal?.addEventListener('abort', () =>
            reject(
              options.signal?.reason instanceof Error
                ? options.signal.reason
                : new Error('Request aborted'),
            ),
          );
        }),
    ),
  );
  const request = new ApiClient(cancellation.signal).request('auth/session');
  const reason = Object.assign(new Error('Account changed'), {
    name: 'AbortError',
  });
  const assertion = expect(request).rejects.toBe(reason);
  cancellation.abort(reason);
  await assertion;
});

it('synchronization is not given the short authentication deadline', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout');
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response('{"ok":true}')),
  );
  await expect(new ApiClient().request('sync/push', {})).resolves.toEqual({
    ok: true,
  });
  expect(timeout).not.toHaveBeenCalled();
});
