import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { formatRunDate } from "@/lib/format-run-date";

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="text-base sm:text-lg font-bold break-words">{children}</dd>
    </div>
  );
}

/** A short card about the next run, with the way to join. The full details are on the Weekly Run page. */
export function HomeNextRun({ run }: { run: Run | null }) {
  return (
    <section
      aria-labelledby="home-next-run-heading"
      className="mx-auto w-full max-w-[1240px] px-4 sm:px-5 pb-16 md:px-10 md:pb-24"
    >
      <Reveal className="flex flex-col gap-6 rounded-(--radius-card) border border-border bg-card p-5 sm:p-6 md:p-10">
        <div>
          <p className="text-[13px] font-semibold tracking-[0.14em] text-accent uppercase">
            / Weekly run
          </p>
          <h2
            id="home-next-run-heading"
            className="mt-3 font-heading text-heading break-words uppercase"
          >
            {run ? run.title : "Next run is being planned"}
          </h2>
        </div>
        {run ? (
          <dl className="grid gap-4 sm:grid-cols-3">
            <Fact label="Date">{formatRunDate(run.runDate)}</Fact>
            <Fact label="Kumpul">{run.kumpulTime}</Fact>
            <Fact label="Titik kumpul">{run.meetingPointName}</Fact>
          </dl>
        ) : (
          <p className="max-w-xl text-muted-foreground">
            We are putting the next Sunday run together. It will show up here as soon as it is
            announced.
          </p>
        )}
        <Reveal variant="fade" delayMs={200}>
          <Button renderAsChild>
            <Link href={run ? "/weekly-run#join" : "/weekly-run"}>
              {run ? "Join this run" : "See the Weekly Run page"}
            </Link>
          </Button>
        </Reveal>
      </Reveal>
    </section>
  );
}
