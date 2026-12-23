"use client";

import { Copy, EyeOff, Globe } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { Run } from "../api/run-schemas";
import { useRunActions } from "../hooks/use-run-actions";
import { RunArchiveButton } from "./run-archive-button";

/**
 * All actions of one run, for its detail page: publish or hide, copy and archive.
 * Each action has its own colour and icon so the admin can tell them apart at a glance.
 */
export function RunActionButtons({ run }: { run: Run }) {
  const { busyRunId, publishRun, unpublishRun, duplicateRun } = useRunActions();
  const isBusy = busyRunId !== null;
  const needsBanner = run.status === "draft" && run.banner === null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {run.status === "draft" ? (
          <Button
            variant="success"
            size="small"
            disabled={isBusy || needsBanner}
            title={needsBanner ? "Add a banner before publishing." : undefined}
            aria-label={`Publish ${run.title}`}
            onClick={() => void publishRun(run)}
          >
            <Globe aria-hidden="true" className="size-4" />
            Publish
          </Button>
        ) : null}
        {run.status === "published" ? (
          <Button
            variant="warning"
            size="small"
            disabled={isBusy}
            aria-label={`Unpublish ${run.title}`}
            onClick={() => void unpublishRun(run)}
          >
            <EyeOff aria-hidden="true" className="size-4" />
            Unpublish
          </Button>
        ) : null}
        <Button
          variant="secondary"
          size="small"
          disabled={isBusy}
          aria-label={`Duplicate ${run.title}`}
          onClick={() => void duplicateRun(run)}
        >
          <Copy aria-hidden="true" className="size-4" />
          Duplicate
        </Button>
        <RunArchiveButton run={run} disabled={isBusy} />
      </div>
      {needsBanner ? (
        <p className="text-sm text-muted-foreground">Add a banner to publish this run.</p>
      ) : null}
    </>
  );
}
