"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import type { Run } from "../api/run-schemas";
import { runAction } from "../api/weekly-runs-api";
import { RUNS_QUERY_KEY } from "./use-run-queries";

/**
 * Publish, unpublish and archive, each with a toast for success and for failure.
 * `busyRunId` is the run that is being changed right now, so the buttons can wait.
 */
export function useRunActions() {
  const queryClient = useQueryClient();
  const [busyRunId, setBusyRunId] = useState<string | null>(null);

  const perform = async (
    run: Run,
    action: "publish" | "unpublish" | "archive",
    successMessage: string,
  ): Promise<boolean> => {
    setBusyRunId(run.id);
    try {
      await runAction(run.id, action);
      await queryClient.invalidateQueries({ queryKey: RUNS_QUERY_KEY });
      toast.success(successMessage);
      return true;
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
      return false;
    } finally {
      setBusyRunId(null);
    }
  };

  return {
    busyRunId,
    publishRun: (run: Run) =>
      perform(run, "publish", `"${run.title}" is published and visible on the website.`),
    unpublishRun: (run: Run) =>
      perform(run, "unpublish", `"${run.title}" is hidden from the website again.`),
    archiveRun: (run: Run) => perform(run, "archive", `"${run.title}" was archived.`),
  };
}
