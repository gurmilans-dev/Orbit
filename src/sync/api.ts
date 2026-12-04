import { apiPath, sessionSchema } from '../../shared/contracts';
export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}
export class ApiClient {
  csrf = '';
  constructor(private signal?: AbortSignal) {}
  async request(path: string, body?: unknown): Promise<unknown> {
    return this.raw(
      path,
      body === undefined ? undefined : JSON.stringify(body),
    );
  }
  async raw(path: string, body?: string): Promise<unknown> {
    // Authentication includes SMTP delivery. Surface a retry instead of an indefinite wait.
    const timeout = path.startsWith('auth/')
      ? AbortSignal.timeout(45_000)
      : path.startsWith('notifications/')
        ? AbortSignal.timeout(20_000)
        : undefined;
    const signals = [this.signal, timeout].filter(
      (signal): signal is AbortSignal => !!signal,
    );
    let response: Response;
    try {
      response = await fetch(apiPath(path), {
        credentials: 'same-origin',
        cache: 'no-store',
        ...(signals.length ? { signal: AbortSignal.any(signals) } : {}),
        ...(body === undefined
          ? {}
          : {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Orbit-CSRF': this.csrf,
              },
              body,
            }),
      });
    } catch (error) {
      if (timeout?.aborted && !this.signal?.aborted)
        throw new ApiError('request_timeout', 0);
      throw error;
    }
    const result: unknown = await response.json().catch(() => undefined);
    const code =
      typeof result === 'object' && result && 'code' in result
        ? String(result.code)
        : 'server_unavailable';
    if (
      path.startsWith('sync/') &&
      (response.status === 426 ||
        (response.status === 404 &&
          (code === 'not_found' || code === 'server_unavailable')))
    )
      throw new ApiError('sync_update_required', response.status);
    if (!response.ok) throw new ApiError(code, response.status);
    if (result === undefined)
      throw new ApiError('server_unavailable', response.status);
    return result;
  }
  async session() {
    const result = sessionSchema.parse(await this.request('auth/session'));
    this.csrf = result.csrf;
    return result;
  }
}
