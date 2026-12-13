import { createFileRoute } from "@tanstack/react-router";
import process from "node:process";
import { escapeHtml, htmlPage } from "@/lib/html-page.server";
import {
  clearOAuthStateCookie,
  exchangeCodeForTokens,
  getRedirectUri,
  verifyOAuthState,
} from "@/lib/tiktok.server";

/**
 * GET /api/tiktok/auth/callback?code=...&state=...
 *
 * TikTok redirects here after authorization. The `state` must match the
 * HttpOnly cookie set by POST /api/tiktok/auth/start in this same browser;
 * only then is the code exchanged and the refresh token shown, to copy into
 * the server env as TIKTOK_REFRESH_TOKEN.
 *
 * Every value from the query string or TikTok's response is HTML-escaped.
 */
export const Route = createFileRoute("/api/tiktok/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const error = url.searchParams.get("error");

        // Verify first: nothing below is reachable without the state cookie
        // from /start, so this page cannot be driven by a crafted link.
        if (!(await verifyOAuthState(request, state))) {
          return htmlPage(
            "Session expired",
            `<h1 class="err">This TikTok connection attempt isn't valid</h1><p>It may have expired (10 minutes) or been started in another browser. <a href="/api/tiktok/auth/start">Start again</a>.</p>`,
            { status: 403 },
          );
        }

        // The state cookie is single-use: clear it on every response from here.
        const clear = { "Set-Cookie": clearOAuthStateCookie() };

        if (error) {
          return htmlPage(
            "TikTok authorization failed",
            `<h1 class="err">Authorization failed</h1><p>TikTok returned: <code>${escapeHtml(error)}</code> — ${escapeHtml(url.searchParams.get("error_description"))}</p>`,
            { status: 400, headers: clear },
          );
        }

        if (!code) {
          return htmlPage(
            "Missing code",
            `<h1 class="err">Missing authorization code</h1><p>No <code>code</code> parameter was returned by TikTok.</p>`,
            { status: 400, headers: clear },
          );
        }

        const clientKey = process.env.TIKTOK_CLIENT_KEY;
        const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
        if (!clientKey || !clientSecret) {
          return htmlPage(
            "Not configured",
            `<h1 class="err">Missing app credentials</h1><p>Set <code>TIKTOK_CLIENT_KEY</code> and <code>TIKTOK_CLIENT_SECRET</code>. See <code>TIKTOK_SETUP.md</code>.</p>`,
            { status: 500, headers: clear },
          );
        }

        const tokens = await exchangeCodeForTokens(
          { clientKey, clientSecret },
          code,
          getRedirectUri(request),
        );

        if (!tokens.refresh_token) {
          return htmlPage(
            "Token exchange failed",
            `<h1 class="err">Could not get a refresh token</h1><p>TikTok returned: <code>${escapeHtml(tokens.error ?? "unknown")}</code> — ${escapeHtml(tokens.error_description)}</p>`,
            { status: 400, headers: clear },
          );
        }

        return htmlPage(
          "TikTok connected",
          `<h1 class="ok">✅ TikTok authorized</h1>
           <p>Copy this refresh token and set it as the <code>TIKTOK_REFRESH_TOKEN</code> environment variable on your server, then restart the container:</p>
           <pre>${escapeHtml(tokens.refresh_token)}</pre>
           <p>Granted scopes: <code>${escapeHtml(tokens.scope ?? "(none reported)")}</code></p>
           <p>Once set, the Behind the Scenes page will pull the latest videos automatically. You can close this tab.</p>`,
          { headers: clear },
        );
      },
    },
  },
});
