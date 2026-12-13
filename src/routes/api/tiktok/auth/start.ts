import { createFileRoute } from "@tanstack/react-router";
import process from "node:process";
import { htmlPage } from "@/lib/html-page.server";
import {
  buildAuthorizeUrl,
  createOAuthState,
  getRedirectUri,
  isAuthorizedAdmin,
  oauthStateCookie,
} from "@/lib/tiktok.server";

/**
 * One-time onboarding: connect @hghvpodcast so the Behind the Scenes feed can
 * pull videos. The redirect URI (this app's /api/tiktok/auth/callback) must be
 * registered in your TikTok for Developers app. See TIKTOK_SETUP.md.
 *
 * GET  /api/tiktok/auth/start  → a form asking for TIKTOK_ADMIN_TOKEN.
 * POST /api/tiktok/auth/start  → verifies the key (sent in the body, never the
 *      URL), binds a random OAuth `state` to this browser with an HttpOnly
 *      cookie, and redirects to TikTok's authorize screen.
 */

// form-action must include TikTok: browsers apply it to the redirect that
// follows the form submission, not just to the form's own target.
const FORM_ACTION = "'self' https://www.tiktok.com";

function formPage(message = "", status = 200): Response {
  return htmlPage(
    "Connect TikTok",
    `<h1>Connect TikTok</h1>
     <p>Enter the admin token (<code>TIKTOK_ADMIN_TOKEN</code>) to start authorising the TikTok account.</p>
     ${message}
     <form method="post" autocomplete="off">
       <label for="key">Admin token</label>
       <input id="key" name="key" type="password" required autofocus>
       <button type="submit">Continue to TikTok</button>
     </form>`,
    { status, formAction: FORM_ACTION },
  );
}

export const Route = createFileRoute("/api/tiktok/auth/start")({
  server: {
    handlers: {
      GET: async () => formPage(),

      POST: async ({ request }) => {
        let providedKey: string | null = null;
        try {
          const value = (await request.formData()).get("key");
          providedKey = typeof value === "string" ? value : null;
        } catch {
          // Malformed body: treated as a missing key below.
        }

        if (!(await isAuthorizedAdmin(providedKey))) {
          // Same response whether the token is wrong or unset: no oracle.
          return formPage(`<p class="err">That admin token was not accepted.</p>`, 403);
        }

        const clientKey = process.env.TIKTOK_CLIENT_KEY;
        if (!clientKey) {
          return htmlPage(
            "Not configured",
            `<h1 class="err">Missing app credentials</h1><p>Set <code>TIKTOK_CLIENT_KEY</code>. See <code>TIKTOK_SETUP.md</code>.</p>`,
            { status: 500 },
          );
        }

        const state = createOAuthState();
        const authorizeUrl = buildAuthorizeUrl(clientKey, getRedirectUri(request), state);

        // 303 so the browser follows with a GET.
        return new Response(null, {
          status: 303,
          headers: {
            Location: authorizeUrl,
            "Set-Cookie": oauthStateCookie(state),
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
          },
        });
      },
    },
  },
});
