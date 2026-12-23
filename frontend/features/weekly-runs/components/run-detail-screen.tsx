"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Tabs } from "@/components/ui/tabs";
import { RunDetailSkeleton } from "@/components/ui/skeleton-patterns";
import { ErrorState } from "@/components/ui/state-panels";
import { RegistrationsPanel } from "@/features/run-registrations/components/registrations-panel";
import { ApiError } from "@/lib/api/api-error";
import { formatRunDate } from "@/lib/format-run-date";

import { useRun } from "../hooks/use-run-queries";
import { RunActionButtons } from "./run-action-buttons";
import { RunForm } from "./run-form";
import { RunStatusBadges } from "./run-status-badges";

export type RunDetailTab = "details" | "registrations";

interface RunDetailScreenProps {
  runId: string;
  initialTab: RunDetailTab;
}

/** One run: its details form and its registrations, in two tabs. */
export function RunDetailScreen({ runId, initialTab }: RunDetailScreenProps) {
  const [activeTab, setActiveTab] = useState<RunDetailTab>(initialTab);
  const { data: run, isPending, isError, error, refetch } = useRun(runId);

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/runs"
        className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Weekly runs
      </Link>

      {isPending ? (
        <RunDetailSkeleton label="Loading the run…" />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load this run."}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl sm:text-3xl uppercase">{run.title}</h1>
              <RunStatusBadges run={run} />
            </div>
            <p className="text-muted-foreground">
              {formatRunDate(run.runDate)} · gather {run.kumpulTime} · {run.meetingPointName}
            </p>
            <RunActionButtons run={run} />
          </div>
          <Tabs
            label="Run sections"
            value={activeTab}
            onValueChange={(tab) => setActiveTab(tab as RunDetailTab)}
            tabs={[
              {
                value: "details",
                label: "Details",
                content: <RunForm mode="edit" run={run} />,
              },
              {
                value: "registrations",
                label: `Registrations (${run.registeredCount})`,
                content: <RegistrationsPanel run={run} />,
              },
            ]}
          />
        </>
      )}
    </div>
  );
}
