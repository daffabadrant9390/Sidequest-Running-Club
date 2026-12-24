"use client";

import { Button } from "@/components/ui/button";
import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import { Reveal } from "@/components/ui/reveal";
import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { ApiError } from "@/lib/api/api-error";
import { formatRunDate } from "@/lib/format-run-date";

import { useNextPublishedRun } from "../hooks/use-next-published-run";
import { NextRunPlannedPanel } from "./next-run-planned-panel";
import { RegistrationPanel } from "./registration-panel";
import { RunInfoCard } from "./run-info-card";
import { RunMapsPanel } from "./run-maps-panel";
import { WeeklyRunSkeleton } from "./weekly-run-skeleton";

const pageContainerStyles = "mx-auto w-full max-w-[1240px] px-4 sm:px-5 md:px-10";

function PageHeading({ title, summary }: { title: string; summary?: string }) {
  return (
    <div className={`${pageContainerStyles} pt-8 pb-6 sm:pt-14 sm:pb-8 md:pt-20`}>
      <p className="text-[13px] font-semibold tracking-[0.14em] text-accent uppercase">
        / Weekly run
      </p>
      <h1 className="mt-3 font-heading text-heading break-words uppercase">{title}</h1>
      {summary ? (
        <p className="mt-3 max-w-xl text-base sm:text-lg text-muted-foreground">{summary}</p>
      ) : null}
    </div>
  );
}

function RunBanner({ run }: { run: Run }) {
  if (!run.banner) {
    return null;
  }
  return (
    <ImageWithPlaceholder
      src={run.banner.publicUrl}
      alt={`Banner of ${run.title}`}
      width={run.banner.widthInPixels ?? 1600}
      height={run.banner.heightInPixels ?? 900}
      iconClassName="size-16"
      showMessage
      className="aspect-video w-full rounded-(--radius-card) object-cover"
    />
  );
}

function PublishedRun({ run }: { run: Run }) {
  const summary = `${formatRunDate(run.runDate)} · ${run.kumpulTime} · ${run.meetingPointName}`;
  return (
    <>
      <PageHeading title={run.title} summary={summary} />
      <div
        className={`${pageContainerStyles} grid items-start gap-6 pb-14 sm:pb-24 lg:grid-cols-2 lg:gap-12`}
      >
        <div className="flex flex-col gap-5">
          <RunBanner run={run} />
          <Reveal>
            <RunInfoCard run={run} />
          </Reveal>
          <Reveal delayMs={100}>
            <RunMapsPanel run={run} />
          </Reveal>
        </div>
        <div className="lg:sticky lg:top-6">
          <Reveal delayMs={150}>
            <RegistrationPanel run={run} />
          </Reveal>
        </div>
      </div>
    </>
  );
}

/** The public Weekly Run page: this week's run and its form, or a note that the next run is coming. */
export function WeeklyRunScreen({ initialRun }: { initialRun?: Run | null }) {
  const { data: run, isPending, isError, error, refetch } = useNextPublishedRun(initialRun);

  if (isError) {
    return (
      <>
        <PageHeading title="Weekly run" />
        <div
          role="alert"
          className={`${pageContainerStyles} flex flex-col items-start gap-3 pb-14 sm:pb-24`}
        >
          <p className="text-accent">
            {error instanceof ApiError ? error.message : "We could not load this week's run."}
          </p>
          <Button variant="secondary" size="small" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      </>
    );
  }

  if (isPending || run === undefined) {
    return (
      <>
        <PageHeading title="Weekly run" />
        <WeeklyRunSkeleton />
      </>
    );
  }

  if (run === null) {
    return (
      <>
        <PageHeading title="Weekly run" />
        <div className={`${pageContainerStyles} pb-14 sm:pb-24`}>
          <NextRunPlannedPanel />
        </div>
      </>
    );
  }

  return <PublishedRun run={run} />;
}
