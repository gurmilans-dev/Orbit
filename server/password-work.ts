import { HttpError } from './errors';

let active = 0;
/** Bound Argon2 memory/CPU per API process; do not accumulate an unbounded work queue. */
export async function passwordWork<T>(work: () => Promise<T>): Promise<T> {
  if (active >= 4) throw new HttpError(429, 'too_many_requests');
  active++;
  try {
    return await work();
  } finally {
    active--;
  }
}
