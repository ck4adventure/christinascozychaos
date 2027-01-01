const FALLBACK = '/blossom';

/**
 * Where to go after signing in, given the untrusted ?from= value. Only paths on
 * this site are allowed. The value is resolved with the same URL parser the
 * browser uses, because string checks miss cases: tabs and newlines are
 * stripped, so "/\t/elsewhere.com" becomes "//elsewhere.com".
 */
export function safeRedirectPath(from: string | null, origin: string): string {
  if (!from?.startsWith('/')) return FALLBACK;
  let url: URL;
  try {
    url = new URL(from, origin);
  } catch {
    return FALLBACK; // "//" has no host and does not parse
  }
  // A path starting "//" would be read as another host when navigated to.
  if (url.origin !== origin || url.pathname.startsWith('//')) return FALLBACK;
  return url.pathname + url.search + url.hash;
}
