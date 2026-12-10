/** Web uses its public origin; Android never emails a localhost address. */
export const NATIVE_CALLBACK="com.clubecampeao.world://auth/callback";
export function authReturnUrl(origin: string, recovery = false, native = import.meta.env.MODE === "android"): string {
  if(native)return NATIVE_CALLBACK;
  return new URL(recovery ? '/reset-password' : '/auth/callback', origin).href;
}

export function authCallbackError(url: string): boolean {
  const parsed = new URL(url);
  const hash = new URLSearchParams(parsed.hash.slice(1));
  return parsed.searchParams.has('error') || hash.has('error');
}

export function clearAuthCallbackUrl(): void {
  const url = new URL(window.location.href);
  for (const key of ['code', 'token_hash', 'type', 'error', 'error_code', 'error_description']) url.searchParams.delete(key);
  if (['access_token', 'refresh_token', 'error', 'type'].some(key => new URLSearchParams(url.hash.slice(1)).has(key))) url.hash = '';
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
}