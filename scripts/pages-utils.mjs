export const DEFAULT_PAGES_URL = 'https://rexroshan.github.io/interactive-cursor-ui/';

/**
 * Normalizes a GitHub Pages or custom domain base URL so it always uses
 * https:// (or explicit http://localhost) and ends with a single trailing slash.
 */
export function normalizeSiteUrl(rawUrl) {
  const input = String(rawUrl ?? '').trim();
  if (!input) return DEFAULT_PAGES_URL;

  const withProtocol = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const parsed = new URL(withProtocol);
  const cleanPath = parsed.pathname.endsWith('/') ? parsed.pathname : `${parsed.pathname}/`;
  return `${parsed.origin}${cleanPath}`;
}

/**
 * Rewrites the default canonical placeholder URL in static HTML, XML, robots,
 * and llms files to match the real deployed GitHub Pages or custom domain URL.
 */
export function rewriteCanonicalUrls(content, siteUrl) {
  const target = normalizeSiteUrl(siteUrl);
  return String(content ?? '').split(DEFAULT_PAGES_URL).join(target);
}
