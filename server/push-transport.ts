import https from 'node:https';
import dns from 'node:dns';
import ipaddr from 'ipaddr.js';
import webpush from 'web-push';
import type { Config } from './config';
import type {
  PushPayload,
  PushSubscriptionInput,
} from '../shared/notifications';

export function publicAddress(address: string): boolean {
  if (!ipaddr.isValid(address)) return false;
  return ipaddr.process(address).range() === 'unicast';
}
export function validPushEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    const hostname = url.hostname.replace(/^\[|\]$/g, '');
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (!url.port || url.port === '443') &&
      hostname !== 'localhost' &&
      !hostname.endsWith('.localhost') &&
      !hostname.endsWith('.local') &&
      (!ipaddr.isValid(hostname) || publicAddress(hostname))
    );
  } catch {
    return false;
  }
}
// The checked DNS result is the address used for the actual connection (no TOCTOU re-resolution).
const agent = new https.Agent({
  lookup(hostname, options, callback) {
    dns.lookup(
      hostname,
      {
        all: true,
        family: typeof options === 'number' ? options : (options.family ?? 0),
      },
      (error, addresses) => {
        if (error) {
          callback(error, '', 4);
          return;
        }
        if (
          !addresses.length ||
          addresses.some((record) => !publicAddress(record.address))
        ) {
          callback(new Error('Unsafe push destination'), '', 4);
          return;
        }
        if (typeof options === 'object' && options.all)
          callback(null, addresses);
        else {
          const address = addresses[0]!;
          callback(null, address.address, address.family);
        }
      },
    );
  },
});
export type PushSender = (
  subscription: PushSubscriptionInput['subscription'],
  payload: PushPayload,
  ttl: number,
) => Promise<number>;

const failureCategories = [
  'BadJwtToken',
  'ExpiredJwtToken',
  'VapidPkHashMismatch',
  'BadVapidPublicKey',
  'BadVapidSubject',
  'BadAuthorizationHeader',
  'BadWebPushRequest',
  'BadTtl',
  'BadUrgency',
  'BadSubscription',
  'Unregistered',
  'UnauthorizedRegistration',
  'InvalidRegistration',
  'NotRegistered',
  'InvalidToken',
  'InvalidAuthentication',
  'UNAUTHENTICATED',
  'PERMISSION_DENIED',
  'THIRD_PARTY_AUTH_ERROR',
] as const;

export function pushFailureCategory(body: string): string {
  return (
    failureCategories.find((category) => body.includes(category)) ??
    'unclassified'
  );
}

export function pushSender(env: Config): PushSender {
  return async (subscription, payload, ttl) => {
    if (!validPushEndpoint(subscription.endpoint))
      throw new Error('Unsafe push destination');
    // https.request does not follow redirects. No proxy setting may bypass the checked agent.
    const details = webpush.generateRequestDetails(
      { endpoint: subscription.endpoint, keys: subscription.keys },
      JSON.stringify(payload),
      {
        TTL: ttl,
        urgency: 'high',
        vapidDetails: {
          subject: env.VAPID_SUBJECT,
          publicKey: env.VAPID_PUBLIC_KEY,
          privateKey: env.VAPID_PRIVATE_KEY,
        },
      },
    );
    return new Promise<number>((resolve, reject) => {
      const request = https.request(
        details.endpoint,
        { method: details.method, headers: details.headers, agent },
        (response) => {
          const status = response.statusCode ?? 500;
          if (status >= 200 && status < 300) {
            clearTimeout(deadline);
            response.destroy();
            resolve(status);
            return;
          }
          // Inspect a bounded response only for known diagnostic categories. Never
          // persist raw bodies, endpoints, subscription keys, JWTs or event content.
          const chunks: Buffer[] = [];
          let size = 0;
          let finished = false;
          const finish = () => {
            if (finished) return;
            finished = true;
            clearTimeout(deadline);
            const category = pushFailureCategory(
              Buffer.concat(chunks).toString('utf8'),
            );
            process.stderr.write(
              `Orbit push rejected (HTTP ${status}, ${category}).\n`,
            );
            response.destroy();
            resolve(status);
          };
          response.on('data', (chunk: Buffer) => {
            chunks.push(chunk.subarray(0, Math.max(0, 2048 - size)));
            size += chunk.length;
            if (size >= 2048) finish();
          });
          response.on('end', finish);
          response.on('close', finish);
          response.on('error', finish);
        },
      );
      const deadline = setTimeout(
        () => request.destroy(new Error('Push deadline exceeded')),
        10_000,
      );
      request.on('error', (error) => {
        clearTimeout(deadline);
        const code =
          'code' in error &&
          typeof error.code === 'string' &&
          [
            'ENOTFOUND',
            'EAI_AGAIN',
            'ECONNREFUSED',
            'ECONNRESET',
            'ENETUNREACH',
            'ETIMEDOUT',
            'CERT_HAS_EXPIRED',
            'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
          ].includes(error.code)
            ? error.code
            : 'connection_failed';
        process.stderr.write(`Orbit push connection failed (${code}).\n`);
        reject(error);
      });
      request.end(details.body);
    });
  };
}
