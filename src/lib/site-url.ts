// Kept separate from site.tsx (which exports a React component) so non-component
// exports don't break React Fast Refresh for that module.

/** Canonical public origin. No trailing slash. */
export const SITE_URL = "https://hergamehervoice.co.uk";

/**
 * Absolute URL on the canonical origin. Use for og:url, og:image, canonical
 * links and the sitemap: crawlers and social networks require absolute URLs.
 * Already-absolute URLs are returned unchanged.
 */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
