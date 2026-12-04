export type MapsProvider = 'google' | 'apple';
const preferenceKey = 'orbit.maps-provider';
let temporary: MapsProvider | undefined;

export function readMapsProvider(): MapsProvider {
  if (temporary) return temporary;
  try {
    return localStorage.getItem(preferenceKey) === 'apple' ? 'apple' : 'google';
  } catch {
    return 'google';
  }
}

export function saveMapsProvider(provider: MapsProvider): boolean {
  try {
    localStorage.setItem(preferenceKey, provider);
    temporary = undefined;
    return true;
  } catch {
    temporary = provider;
    return false;
  }
}

export function directionsUrl(
  location: string,
  provider: MapsProvider,
): string {
  const url = new URL(
    provider === 'apple'
      ? 'https://maps.apple.com/directions'
      : 'https://www.google.com/maps/dir/?api=1',
  );
  url.searchParams.set('destination', location);
  return url.href;
}
