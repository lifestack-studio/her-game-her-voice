// Minimal standalone HTML responses for server routes (e.g. the TikTok OAuth
// onboarding pages). Server-only.

/**
 * Escape a value for safe interpolation into HTML text or a quoted attribute.
 * Anything that did not originate as a literal in our own code (query
 * parameters, form fields, third-party API responses) MUST pass through this.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

export interface HtmlPageOptions {
  status?: number;
  /**
   * CSP form-action sources. Defaults to 'none' (page has no form). Note that
   * browsers also apply form-action to redirects that follow a submission, so
   * a form whose handler redirects off-site must list that destination too.
   */
  formAction?: string;
  /** Extra response headers, e.g. Set-Cookie. */
  headers?: Record<string, string>;
}

/** `body` must already be escaped HTML; `title` is escaped here. */
export function htmlPage(title: string, body: string, opts: HtmlPageOptions = {}): Response {
  const { status = 200, formAction = "'none'", headers = {} } = opts;
  return new Response(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title><style>body{font-family:ui-sans-serif,system-ui,sans-serif;max-width:640px;margin:3rem auto;padding:0 1rem;color:#1f1f1f;line-height:1.5}code,pre{background:#f4f4f5;border-radius:8px}pre{padding:1rem;overflow:auto;white-space:pre-wrap;word-break:break-all}h1{font-size:1.4rem}.ok{color:#15803d}.err{color:#b91c1c}input,button{font:inherit;padding:.5rem .75rem;border-radius:8px;border:1px solid #d4d4d8}input{width:100%;box-sizing:border-box;margin:.5rem 0 1rem}button{background:#430650;color:#fff;border:0;cursor:pointer}</style></head><body>${body}</body></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        // These pages never need script: forbid it outright (defence in depth).
        "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action ${formAction}; frame-ancestors 'none'`,
        // Pages may show secrets (refresh token): never cache, never leak the URL.
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        ...headers,
      },
    },
  );
}
