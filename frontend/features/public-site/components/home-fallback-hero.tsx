import Link from "next/link";

import { Button } from "@/components/ui/button";

/** Shown instead of the carousel when no slide is shown on the website or the slides cannot be loaded. */
export function HomeFallbackHero() {
  return (
    <section className="flex flex-col items-center justify-center gap-5 px-5 py-24 text-center md:py-36">
      <p className="font-heading text-5xl uppercase md:text-7xl">Sidequest</p>
      <p className="text-lg text-muted-foreground">No pace. No pressure. Just run.</p>
      <Button renderAsChild>
        <Link href="/weekly-run">See this week&apos;s run</Link>
      </Button>
    </section>
  );
}
