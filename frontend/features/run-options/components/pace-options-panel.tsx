"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Gauge } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/api-error";

import { createPaceOption, deletePaceOption, updatePaceOption } from "../api/run-option-api";
import { paceOptionFormSchema, type PaceOptionFormValues } from "../api/run-option-form-schemas";
import type { PaceOption } from "../api/run-option-schemas";
import { PACE_OPTIONS_QUERY_KEY, usePaceOptions } from "../hooks/use-run-options";
import { RunOptionList } from "./run-option-list";

function showFailure(error: unknown) {
  toast.error(
    error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
  );
}

/** Add, change and remove the pace groups a run can offer. */
export function PaceOptionsPanel() {
  const queryClient = useQueryClient();
  const paceQuery = usePaceOptions();
  const [optionBeingEdited, setOptionBeingEdited] = useState<PaceOption | null>(null);
  const [optionToDelete, setOptionToDelete] = useState<PaceOption | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PaceOptionFormValues>({
    resolver: zodResolver(paceOptionFormSchema),
    defaultValues: { name: "" },
  });

  const refreshList = () => queryClient.invalidateQueries({ queryKey: PACE_OPTIONS_QUERY_KEY });
  const stopEditing = () => {
    setOptionBeingEdited(null);
    reset({ name: "" });
  };

  const submitForm = handleSubmit(async ({ name }) => {
    try {
      const savedOption = optionBeingEdited
        ? await updatePaceOption(optionBeingEdited.id, { name })
        : await createPaceOption({ name });
      await refreshList();
      toast.success(
        optionBeingEdited
          ? `Changed it to ${savedOption.name}.`
          : `${savedOption.name} is now an option.`,
      );
      stopEditing();
    } catch (error) {
      showFailure(error);
    }
  });

  const removeOption = async (option: PaceOption) => {
    try {
      await deletePaceOption(option.id);
      await refreshList();
      toast.success(`Removed ${option.name}.`);
      if (optionBeingEdited?.id === option.id) {
        stopEditing();
      }
      setOptionToDelete(null);
    } catch (error) {
      showFailure(error);
    }
  };

  const startEditing = (optionId: string) => {
    const chosenOption = paceQuery.data?.find((option) => option.id === optionId);
    if (chosenOption) {
      setOptionBeingEdited(chosenOption);
      reset({ name: chosenOption.name });
    }
  };

  const askToDelete = (optionId: string) => {
    setOptionToDelete(paceQuery.data?.find((option) => option.id === optionId) ?? null);
  };

  let listContent;
  if (paceQuery.isPending) {
    listContent = <FormSkeleton label="Loading pace groups" fieldCount={2} />;
  } else if (paceQuery.isError) {
    listContent = (
      <ErrorState
        message="We could not load the pace groups."
        onRetry={() => void paceQuery.refetch()}
      />
    );
  } else if (paceQuery.data.length === 0) {
    listContent = (
      <EmptyState
        icon={Gauge}
        message="No pace groups yet."
        hint="Add the first one below, for example Easy."
      />
    );
  } else {
    listContent = (
      <RunOptionList
        label="Pace groups"
        items={paceQuery.data.map((option) => ({ id: option.id, label: option.name }))}
        onEdit={startEditing}
        onDelete={askToDelete}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {listContent}
      <form
        onSubmit={submitForm}
        noValidate
        className="flex flex-col gap-3 rounded-(--radius-input) bg-soft-surface p-4"
      >
        <h3 className="text-sm font-semibold">
          {optionBeingEdited ? `Change ${optionBeingEdited.name}` : "Add a pace group"}
        </h3>
        <TextField
          label="Name"
          placeholder="For example Easy, 6:30 to 7:30 /km"
          errorMessage={errors.name?.message}
          {...register("name")}
        />
        <div className="flex flex-wrap justify-end gap-2">
          {optionBeingEdited ? (
            <Button variant="ghost" onClick={stopEditing} disabled={isSubmitting}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : optionBeingEdited ? "Save change" : "Add pace group"}
          </Button>
        </div>
      </form>
      {optionToDelete ? (
        <ConfirmDialog
          title={`Remove ${optionToDelete.name}?`}
          description="Runs that already offer this pace group keep it. It only disappears from the list of options."
          confirmLabel="Remove"
          onConfirm={() => removeOption(optionToDelete)}
          onClose={() => setOptionToDelete(null)}
        />
      ) : null}
    </div>
  );
}
