import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/page-hero";
import { absoluteUrl } from "@/lib/site-url";

const TIKTOK_HANDLE = "hghvpodcast";
const TIKTOK_PROFILE_URL = `https://www.tiktok.com/@${TIKTOK_HANDLE}`;
const TIKTOK_EMBED_SCRIPT = "https://www.tiktok.com/embed.js";

/**
 * TikTok's official Creator Profile embed: a profile card with up to ten of
 * the account's most recent videos, served and kept current by TikTok. No API
 * key, developer app or login is involved.
 * https://developers.tiktok.com/doc/embed-creator-profiles/
 *
 * embed.js replaces the <blockquote> below with TikTok's iframe. The inner
 * content is the fallback shown until then, and permanently if the script is
 * blocked (ad/tracker blockers often block TikTok), so it is a usable link.
 */
const CREATOR_EMBED_HTML = `
<blockquote class="tiktok-embed" cite="${TIKTOK_PROFILE_URL}" data-unique-id="${TIKTOK_HANDLE}" data-embed-type="creator" style="max-width: 720px; min-width: 288px; margin: 0 auto;">
  <section>
    <a target="_blank" rel="noopener noreferrer" href="${TIKTOK_PROFILE_URL}?refer=creator_embed"
       class="mx-auto flex max-w-md flex-col items-center gap-2 rounded-2xl bg-navy-gradient px-8 py-14 text-center text-white no-underline">
      <span class="font-display text-sm font-semibold uppercase tracking-wide text-white/70">Behind the scenes on TikTok</span>
      <span class="font-display text-2xl font-bold">@${TIKTOK_HANDLE}</span>
      <span class="text-sm text-white/70">Watch our latest clips on TikTok &rarr;</span>
    </a>
  </section>
</blockquote>`;

export const Route = createFileRoute("/behind-the-scenes")({
  head: () => ({
    meta: [
      { title: "Behind the Scenes | Her Game, Her Voice" },
      {
        name: "description",
        content:
          "The moments between the moments. Watch the latest behind-the-scenes TikTok clips from the Her Game, Her Voice podcast.",
      },
      { property: "og:title", content: "Behind the Scenes | Her Game, Her Voice" },
      {
        property: "og:description",
        content: "The moments between the moments — the latest behind-the-scenes TikTok clips.",
      },
      { property: "og:url", content: absoluteUrl("/behind-the-scenes") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/behind-the-scenes") }],
  }),
  component: BehindTheScenesPage,
});

function BehindTheScenesPage() {
  return (
    <>
      <PageHero title="Behind the Scenes" subtitle="The moments between the moments">
        <p className="mt-3 max-w-xl text-white/70">
          Not everything makes the final cut… and that’s probably a good thing. Catch our latest clips straight from
          TikTok.
        </p>
      </PageHero>

      <section className="bg-background py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <TikTokCreatorEmbed />

          <p className="mt-10 text-center text-sm text-muted-foreground">
            Follow{" "}
            <a
              href={TIKTOK_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-secondary-foreground underline underline-offset-4"
            >
              @{TIKTOK_HANDLE}
            </a>{" "}
            on TikTok for everything in between.
          </p>
        </div>
      </section>

      <section className="bg-secondary">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-16 text-center sm:px-6">
          <h2 className="font-display text-3xl font-bold text-primary sm:text-4xl">Got footage we should see?</h2>
          <Button asChild variant="coral" size="lg">
            <Link to="/contact">Send It Our Way</Link>
          </Button>
        </div>
      </section>
    </>
  );
}

function TikTokCreatorEmbed() {
  useEffect(() => {
    // embed.js scans the page for .tiktok-embed once, when it executes. After a
    // client-side navigation it may already be loaded, so remove any previous
    // copy and insert a fresh one to make it scan this page's blockquote.
    document.querySelectorAll(`script[src="${TIKTOK_EMBED_SCRIPT}"]`).forEach((s) => s.remove());
    const script = document.createElement("script");
    script.src = TIKTOK_EMBED_SCRIPT;
    script.async = true;
    document.body.appendChild(script);
    return () => script.remove();
  }, []);

  // dangerouslySetInnerHTML keeps React out of this subtree: embed.js swaps
  // the blockquote for an iframe, and React must not reconcile against that.
  // The markup is a constant defined in this file (no user input).
  return <div className="min-h-[480px]" dangerouslySetInnerHTML={{ __html: CREATOR_EMBED_HTML }} />;
}
