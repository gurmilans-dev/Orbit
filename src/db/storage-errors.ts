export class PersistenceError extends Error {
  constructor(message: string, cause: unknown) {
    super(message, { cause });
    this.name = 'PersistenceError';
  }
}

export function storageErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'VersionError') {
    return 'Your local data was opened by a newer version of Orbit. Open the newer version to continue.';
  }
  if (name === 'QuotaExceededError') {
    return 'Your browser has run out of storage space. Free some space, then try again.';
  }
  return 'Your browser could not open local storage. Check its storage permissions, then try again.';
}
