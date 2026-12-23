import Link from "next/link";

import { Button } from "@/components/ui/button";

/** Shown instead of the carousel when no slide is shown on the website or the slides cannot be loaded. */
export function HomeFallbackHero() {
  return (
    <section className="flex flex-col items-center justify-center gap-5 px-5 py-16 text-center sm:py-24 md:py-36">
      <p className="font-heading text-display uppercase">Sidequest</p>
      <p className="text-base sm:text-lg text-muted-foreground">No pace. No pressure. Just run.</p>
      <Button renderAsChild>
        <Link href="/weekly-run">See this week&apos;s run</Link>
      </Button>
    </section>
  );
}
