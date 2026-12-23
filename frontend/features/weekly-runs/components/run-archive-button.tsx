"use client";

import { Archive } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

import type { Run } from "../api/run-schemas";
import { useRunActions } from "../hooks/use-run-actions";

interface RunArchiveButtonProps {
  run: Run;
  /** Lets a parent that runs other actions on the same run hold this button while it works. */
  disabled?: boolean;
}

/** Archives a run after the admin confirms. Archived runs have nothing left to archive. */
export function RunArchiveButton({ run, disabled = false }: RunArchiveButtonProps) {
  const { busyRunId, archiveRun } = useRunActions();
  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);

  if (run.status === "archived") {
    return null;
  }

  return (
    <>
      <Button
        variant="danger"
        size="small"
        disabled={disabled || busyRunId !== null}
        aria-label={`Archive ${run.title}`}
        onClick={() => setIsArchiveDialogOpen(true)}
      >
        <Archive aria-hidden="true" className="size-4" />
        Archive
      </Button>
      {isArchiveDialogOpen ? (
        <ConfirmDialog
          title="Archive run"
          description={`"${run.title}" will disappear from the website and from the active list. Its registrations are kept.`}
          confirmLabel="Archive"
          onClose={() => setIsArchiveDialogOpen(false)}
          onConfirm={async () => {
            if (await archiveRun(run)) {
              setIsArchiveDialogOpen(false);
            }
          }}
        />
      ) : null}
    </>
  );
}
