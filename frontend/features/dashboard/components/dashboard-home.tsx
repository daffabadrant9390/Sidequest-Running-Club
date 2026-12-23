"use client";

import {
  CalendarPlus,
  ExternalLink,
  Images,
  MessageSquare,
  TriangleAlert,
  Upload,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import { OverviewSkeleton } from "@/components/ui/skeleton-patterns";
import { ErrorState } from "@/components/ui/state-panels";
import { useCurrentUser } from "@/features/authentication/hooks/use-current-user";
import { useOverview } from "@/features/overview/hooks/use-overview";
import type { Overview } from "@/features/overview/api/overview-schemas";
import { RunStatusBadges } from "@/features/weekly-runs/components/run-status-badges";
import { ApiError } from "@/lib/api/api-error";
import { formatRunDate } from "@/lib/format-run-date";

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-(--radius-card) border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-heading text-2xl sm:text-3xl">{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-(--radius-card) border border-border bg-card p-4 sm:p-5">
      <h2 className="font-heading text-lg uppercase">{title}</h2>
      {children}
    </section>
  );
}

function formatSignUpTime(createdAt: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(createdAt));
}

function NextRunSection({ overview }: { overview: Overview }) {
  const { nextRun } = overview;
  if (!nextRun) {
    return (
      <Section title="This week">
        <p className="text-muted-foreground">
          There is no upcoming run yet. Create one so people can sign up.
        </p>
      </Section>
    );
  }

  const spotsText =
    nextRun.capacity === null
      ? `${nextRun.registeredCount} registered`
      : `${nextRun.registeredCount} of ${nextRun.capacity} spots filled`;
  const fillPercent =
    nextRun.capacity === null || nextRun.capacity === 0
      ? 0
      : Math.min(100, Math.round((nextRun.registeredCount / nextRun.capacity) * 100));

  return (
    <Section title="This week">
      {nextRun.banner ? (
        <ImageWithPlaceholder
          src={nextRun.banner.publicUrl}
          alt={`Banner of ${nextRun.title}`}
          width={640}
          height={360}
          showMessage
          className="aspect-video w-full max-w-md rounded-(--radius-input) border border-border object-cover"
        />
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-heading text-xl uppercase">{nextRun.title}</h3>
        <RunStatusBadges run={nextRun} />
      </div>
      <p className="text-muted-foreground">
        {formatRunDate(nextRun.runDate)} · {nextRun.kumpulTime} · {nextRun.meetingPointName}
      </p>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-semibold">{spotsText}</p>
        {nextRun.capacity === null ? null : (
          <div
            role="progressbar"
            aria-label="Spots filled"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fillPercent}
            className="h-2 w-full max-w-md overflow-hidden rounded-full bg-soft-surface"
          >
            <div className="h-full bg-accent" style={{ width: `${fillPercent}%` }} />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="info" size="small" renderAsChild>
          <Link href={`/admin/runs/${nextRun.id}`}>Edit run</Link>
        </Button>
        <Button variant="secondary" size="small" renderAsChild>
          <Link href={`/admin/runs/${nextRun.id}?tab=registrations`}>See the list</Link>
        </Button>
      </div>
    </Section>
  );
}

function OverviewContent({ overview }: { overview: Overview }) {
  return (
    <>
      {overview.hasPublishedUpcomingRun ? null : (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-(--radius-card) bg-warning-surface p-4 text-warning"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <p className="font-medium">
            No run is published for the coming Sunday. Visitors see the “next run is being made”
            page until you publish one.
          </p>
        </div>
      )}

      <NextRunSection overview={overview} />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Registered" value={overview.nextRun?.registeredCount ?? 0} />
        <StatCard label="New messages" value={overview.newMessageCount} />
        <StatCard label="First timers" value={overview.firstTimerCount} />
      </div>

      <Section title="Latest sign-ups">
        {overview.latestSignUps.length === 0 ? (
          <p className="text-muted-foreground">No one has signed up yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {overview.latestSignUps.map((signUp) => (
              <li key={signUp.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold">
                  {signUp.fullName}
                  {signUp.isFirstTime ? <Badge tone="accent">First time</Badge> : null}
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatSignUpTime(signUp.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Quick actions">
        <div className="flex flex-wrap gap-2">
          <Button renderAsChild>
            <Link href="/admin/runs/new">
              <CalendarPlus aria-hidden="true" className="size-5" />
              New run
            </Link>
          </Button>
          <Button variant="secondary" renderAsChild>
            <Link href="/admin/gallery">
              <Upload aria-hidden="true" className="size-5" />
              Upload to gallery
            </Link>
          </Button>
          <Button variant="secondary" renderAsChild>
            <Link href="/admin/hero-slides">
              <Images aria-hidden="true" className="size-5" />
              Change hero slides
            </Link>
          </Button>
          <Button variant="secondary" renderAsChild>
            <Link href="/admin/messages">
              <MessageSquare aria-hidden="true" className="size-5" />
              Read messages
            </Link>
          </Button>
          <Button variant="ghost" renderAsChild>
            <a href="/" target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" className="size-5" />
              View website
            </a>
          </Button>
        </div>
      </Section>
    </>
  );
}

/** The first dashboard screen: what is happening this week and where to go next. */
export function DashboardHome() {
  const { data: currentUser } = useCurrentUser();
  const { data: overview, isPending, isError, error, refetch } = useOverview();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl uppercase">Overview</h1>
        <p className="text-muted-foreground">Signed in as {currentUser?.displayName}.</p>
      </div>
      {isPending ? (
        <OverviewSkeleton label="Loading the overview…" />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load the overview."}
          onRetry={() => void refetch()}
        />
      ) : (
        <OverviewContent overview={overview} />
      )}
    </div>
  );
}
