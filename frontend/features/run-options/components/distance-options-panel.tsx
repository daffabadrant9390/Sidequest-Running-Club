"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Ruler } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SelectField } from "@/components/ui/select-field";
import { FormSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/api-error";

import {
  createDistanceOption,
  deleteDistanceOption,
  updateDistanceOption,
} from "../api/run-option-api";
import {
  distanceOptionFormSchema,
  EMPTY_DISTANCE_FORM_VALUES,
  parseDistanceAmount,
  toDistanceFormValues,
  type DistanceOptionFormValues,
} from "../api/run-option-form-schemas";
import type { DistanceOption } from "../api/run-option-schemas";
import { DISTANCE_OPTIONS_QUERY_KEY, useDistanceOptions } from "../hooks/use-run-options";
import { RunOptionList } from "./run-option-list";

const UNIT_OPTIONS = [
  { value: "k", label: "K (kilometer)" },
  { value: "meter", label: "Meter" },
] as const;

function showFailure(error: unknown) {
  toast.error(
    error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
  );
}

/** Add, change and remove the distances a run can offer. The unit is K or meter. */
export function DistanceOptionsPanel() {
  const queryClient = useQueryClient();
  const distancesQuery = useDistanceOptions();
  const [optionBeingEdited, setOptionBeingEdited] = useState<DistanceOption | null>(null);
  const [optionToDelete, setOptionToDelete] = useState<DistanceOption | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DistanceOptionFormValues>({
    resolver: zodResolver(distanceOptionFormSchema),
    defaultValues: EMPTY_DISTANCE_FORM_VALUES,
  });

  const refreshList = () => queryClient.invalidateQueries({ queryKey: DISTANCE_OPTIONS_QUERY_KEY });
  const stopEditing = () => {
    setOptionBeingEdited(null);
    reset(EMPTY_DISTANCE_FORM_VALUES);
  };

  const submitForm = handleSubmit(async (values) => {
    const body = { amount: parseDistanceAmount(values.amount), unit: values.unit };
    try {
      const savedOption = optionBeingEdited
        ? await updateDistanceOption(optionBeingEdited.id, body)
        : await createDistanceOption(body);
      await refreshList();
      toast.success(
        optionBeingEdited
          ? `Changed it to ${savedOption.label}.`
          : `${savedOption.label} is now an option.`,
      );
      stopEditing();
    } catch (error) {
      showFailure(error);
    }
  });

  const removeOption = async (option: DistanceOption) => {
    try {
      await deleteDistanceOption(option.id);
      await refreshList();
      toast.success(`Removed ${option.label}.`);
      if (optionBeingEdited?.id === option.id) {
        stopEditing();
      }
      setOptionToDelete(null);
    } catch (error) {
      showFailure(error);
    }
  };

  const startEditing = (optionId: string) => {
    const chosenOption = distancesQuery.data?.find((option) => option.id === optionId);
    if (chosenOption) {
      setOptionBeingEdited(chosenOption);
      reset(toDistanceFormValues(chosenOption));
    }
  };

  const askToDelete = (optionId: string) => {
    setOptionToDelete(distancesQuery.data?.find((option) => option.id === optionId) ?? null);
  };

  let listContent;
  if (distancesQuery.isPending) {
    listContent = <FormSkeleton label="Loading distances" fieldCount={2} />;
  } else if (distancesQuery.isError) {
    listContent = (
      <ErrorState
        message="We could not load the distances."
        onRetry={() => void distancesQuery.refetch()}
      />
    );
  } else if (distancesQuery.data.length === 0) {
    listContent = (
      <EmptyState
        icon={Ruler}
        message="No distances yet."
        hint="Add the first one below, for example 5 K."
      />
    );
  } else {
    listContent = (
      <RunOptionList
        label="Distances"
        items={distancesQuery.data}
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
          {optionBeingEdited ? `Change ${optionBeingEdited.label}` : "Add a distance"}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Distance"
            inputMode="decimal"
            placeholder="For example 15 or 2.5"
            errorMessage={errors.amount?.message}
            {...register("amount")}
          />
          <Controller
            control={control}
            name="unit"
            render={({ field }) => (
              <SelectField
                label="Unit"
                options={UNIT_OPTIONS}
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {optionBeingEdited ? (
            <Button variant="ghost" onClick={stopEditing} disabled={isSubmitting}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : optionBeingEdited ? "Save change" : "Add distance"}
          </Button>
        </div>
      </form>
      {optionToDelete ? (
        <ConfirmDialog
          title={`Remove ${optionToDelete.label}?`}
          description="Runs that already offer this distance keep it. It only disappears from the list of options."
          confirmLabel="Remove"
          onConfirm={() => removeOption(optionToDelete)}
          onClose={() => setOptionToDelete(null)}
        />
      ) : null}
    </div>
  );
}
