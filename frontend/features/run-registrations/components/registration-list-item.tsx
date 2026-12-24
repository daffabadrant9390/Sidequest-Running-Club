"use client";

import { useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RUNS_QUERY_KEY } from "@/features/weekly-runs/hooks/use-run-queries";
import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { ApiError } from "@/lib/api/api-error";

import { buildWhatsappReminderLink } from "../api/build-whatsapp-reminder-link";
import { deleteRegistration, updateRegistrationStatus } from "../api/registration-api";
import type { Registration } from "../api/registration-schemas";
import { REGISTRATIONS_QUERY_KEY } from "../hooks/use-registration-queries";

function formatRegisteredAt(createdAt: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(createdAt));
}

function errorMessageFor(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
}

interface RegistrationListItemProps {
  registration: Registration;
  run: Run;
}

/** One person who registered, with a WhatsApp reminder, cancel or restore, and delete. */
export function RegistrationListItem({ registration, run }: RegistrationListItemProps) {
  const queryClient = useQueryClient();
  const [isBusy, setIsBusy] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const isCancelled = registration.status === "cancelled";

  const refreshLists = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: REGISTRATIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: RUNS_QUERY_KEY }),
    ]);
  };

  const changeStatus = async () => {
    setIsBusy(true);
    try {
      await updateRegistrationStatus(
        run.id,
        registration.id,
        isCancelled ? "registered" : "cancelled",
      );
      await refreshLists();
      toast.success(
        isCancelled
          ? `${registration.fullName} is registered again.`
          : `${registration.fullName}'s registration was cancelled.`,
      );
    } catch (error) {
      toast.error(errorMessageFor(error));
    } finally {
      setIsBusy(false);
    }
  };

  const details = [
    registration.distance,
    registration.paceGroup ? `${registration.paceGroup} pace` : null,
    registration.instagramHandle ? `@${registration.instagramHandle}` : null,
  ].filter(Boolean);

  return (
    <li className="flex flex-col gap-3 rounded-(--radius-card) border border-border bg-card p-4 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold break-words">{registration.fullName}</p>
          {registration.isFirstTime ? <Badge tone="success">First time</Badge> : null}
          {isCancelled ? <Badge tone="warning">Cancelled</Badge> : null}
        </div>
        {registration.email ? (
          <p className="text-sm break-all text-muted-foreground">{registration.email}</p>
        ) : null}
        <p className="text-sm text-muted-foreground">{registration.whatsappNumber}</p>
        {details.length > 0 ? (
          <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
        ) : null}
        {registration.note ? (
          <p className="text-sm break-words text-muted-foreground">“{registration.note}”</p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Registered {formatRegisteredAt(registration.createdAt)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {isCancelled ? null : (
          <Button
            renderAsChild
            variant="secondary"
            size="small"
            aria-label={`Remind ${registration.fullName} on WhatsApp`}
          >
            <a
              href={buildWhatsappReminderLink({ registration, run })}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              Remind on WhatsApp
            </a>
          </Button>
        )}
        <Button
          variant="secondary"
          size="small"
          disabled={isBusy}
          aria-label={`${isCancelled ? "Restore" : "Cancel"} ${registration.fullName}`}
          onClick={() => void changeStatus()}
        >
          {isCancelled ? "Restore" : "Cancel"}
        </Button>
        <Button
          variant="danger"
          size="small"
          disabled={isBusy}
          aria-label={`Delete ${registration.fullName}`}
          onClick={() => setIsDeleteDialogOpen(true)}
        >
          Delete
        </Button>
      </div>
      {isDeleteDialogOpen ? (
        <ConfirmDialog
          title="Delete registration"
          description={`${registration.fullName} will be removed from this run for good. If they only cannot come, cancel the registration instead.`}
          confirmLabel="Delete"
          onClose={() => setIsDeleteDialogOpen(false)}
          onConfirm={async () => {
            try {
              await deleteRegistration(run.id, registration.id);
              await refreshLists();
              toast.success(`${registration.fullName} was deleted.`);
              setIsDeleteDialogOpen(false);
            } catch (error) {
              toast.error(errorMessageFor(error));
            }
          }}
        />
      ) : null}
    </li>
  );
}
