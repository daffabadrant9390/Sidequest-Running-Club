import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import type { SiteLinks } from "@/lib/site-links";

/** Where to follow the club and how to get in touch. */
export function HomeJoinSection({ links }: { links: SiteLinks }) {
  return (
    <section
      aria-labelledby="home-join-heading"
      className="mx-auto w-full max-w-[1240px] px-4 sm:px-5 pb-20 md:px-10 md:pb-28"
    >
      <Reveal className="rounded-(--radius-card) bg-foreground px-5 py-9 text-background sm:px-6 sm:py-12 md:px-12 md:py-16">
        <h2
          id="home-join-heading"
          className="max-w-2xl font-heading text-display-sm break-words uppercase"
        >
          Run with us
        </h2>
        <p className="mt-4 max-w-xl text-base sm:text-lg opacity-80">
          Follow the club to hear about the next run first, or send us a message with your
          questions.
        </p>
        <Reveal variant="fade" delayMs={200} className="mt-8 flex flex-wrap gap-3">
          {links.whatsappChannelUrl ? (
            <Button renderAsChild>
              <a href={links.whatsappChannelUrl} target="_blank" rel="noopener noreferrer">
                Join the WhatsApp channel
              </a>
            </Button>
          ) : null}
          <Button renderAsChild variant={links.whatsappChannelUrl ? "secondary" : "primary"}>
            <a href={links.instagramUrl} target="_blank" rel="noopener noreferrer">
              Follow @{links.instagramHandle}
            </a>
          </Button>
          <Button renderAsChild variant="secondary">
            <Link href="/contact">Contact us</Link>
          </Button>
        </Reveal>
      </Reveal>
    </section>
  );
}
