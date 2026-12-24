"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Settings2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { MultiChoiceChips } from "@/components/ui/multi-choice-chips";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { DateField } from "@/components/ui/date-field";
import { SelectField } from "@/components/ui/select-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { TimeField } from "@/components/ui/time-field";
import { RunOptionsDialog } from "@/features/run-options/components/run-options-dialog";
import { useDistanceOptions, usePaceOptions } from "@/features/run-options/hooks/use-run-options";
import { ImageUploadField } from "@/features/media-uploads/components/image-upload-field";
import { ApiError } from "@/lib/api/api-error";
import { getTodayInJakarta } from "@/lib/format-run-date";

import {
  buildRunFormSchema,
  EMPTY_RUN_FORM_VALUES,
  toRunFormValues,
  toRunRequestBody,
  type RunFormValues,
} from "../api/run-form-schemas";
import type { Run } from "../api/run-schemas";
import { createRun, updateRun } from "../api/weekly-runs-api";
import { RUNS_QUERY_KEY } from "../hooks/use-run-queries";

const KIND_OPTIONS = [
  { value: "weekly", label: "Weekly run" },
  { value: "special", label: "Special run" },
] as const;

type RunFormProps = { mode: "create" } | { mode: "edit"; run: Run };

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-(--radius-card) border border-border bg-card p-4 sm:p-5">
      <h2 className="font-heading text-lg uppercase">{title}</h2>
      {children}
    </section>
  );
}

/**
 * The options the admin keeps, plus anything the run already has that is no longer in that list,
 * so an older run never loses a choice just because the option was removed.
 */
function buildChoices(keptOptions: string[], chosenOptions: string[]) {
  const allLabels = [
    ...keptOptions,
    ...chosenOptions.filter((chosen) => !keptOptions.includes(chosen)),
  ];
  return allLabels.map((optionLabel) => ({ value: optionLabel, label: optionLabel }));
}

/** Creates a run or changes one. Every field is checked before anything is sent. */
export function RunForm(props: RunFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [uploadsInProgress, setUploadsInProgress] = useState(0);
  const [isManagingOptions, setIsManagingOptions] = useState(false);
  const distancesQuery = useDistanceOptions();
  const paceGroupsQuery = usePaceOptions();
  const runBeingEdited = props.mode === "edit" ? props.run : null;
  const allowPastDate = props.mode === "edit";

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RunFormValues>({
    resolver: zodResolver(buildRunFormSchema({ allowPastDate })),
    defaultValues: runBeingEdited ? toRunFormValues(runBeingEdited) : EMPTY_RUN_FORM_VALUES,
  });

  const chosenRunDate = useWatch({ control, name: "runDate" });
  const chosenDistances = useWatch({ control, name: "distanceOptions" });
  const chosenPaceGroups = useWatch({ control, name: "paceGroups" });
  const trackUpload = (isBusy: boolean) =>
    setUploadsInProgress((count) => count + (isBusy ? 1 : -1));

  const submitForm = handleSubmit(async (values) => {
    const requestBody = toRunRequestBody(values);
    try {
      if (runBeingEdited) {
        await updateRun(runBeingEdited.id, requestBody);
        await queryClient.invalidateQueries({ queryKey: RUNS_QUERY_KEY });
        toast.success("Saved the changes.");
      } else {
        const createdRun = await createRun(requestBody);
        await queryClient.invalidateQueries({ queryKey: RUNS_QUERY_KEY });
        toast.success(`"${createdRun.title}" was created as a draft.`);
        router.replace(`/admin/runs/${createdRun.id}`);
      }
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  return (
    <form onSubmit={submitForm} noValidate className="flex flex-col gap-6">
      <FormSection title="Basics">
        <TextField
          label="Title"
          placeholder="Sunday Long Run"
          errorMessage={errors.title?.message}
          {...register("title")}
        />
        <Controller
          control={control}
          name="kind"
          render={({ field }) => (
            <SelectField
              label="Type"
              options={KIND_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              hint="Weekly runs repeat every week. Use special for one-off events."
              errorMessage={errors.kind?.message}
            />
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={control}
            name="runDate"
            render={({ field }) => (
              <DateField
                label="Date"
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                {...(allowPastDate ? {} : { earliestDate: getTodayInJakarta() })}
                errorMessage={errors.runDate?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="kumpulTime"
            render={({ field }) => (
              <TimeField
                label="Gathering time"
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                hint="Jakarta time. Registration closes at this time."
                errorMessage={errors.kumpulTime?.message}
              />
            )}
          />
        </div>
        <TextareaField
          label="Description (optional)"
          hint="A short note for runners, for example the pace and what happens afterwards."
          errorMessage={errors.description?.message}
          {...register("description")}
        />
      </FormSection>

      <FormSection title="Where to meet">
        <TextField
          label="Meeting point"
          placeholder="Gelora Bung Karno, Gate 5"
          errorMessage={errors.meetingPointName?.message}
          {...register("meetingPointName")}
        />
        <TextField
          label="Meeting point map link (optional)"
          type="url"
          placeholder="https://maps.app.goo.gl/…"
          errorMessage={errors.meetingPointUrl?.message}
          {...register("meetingPointUrl")}
        />
        <TextField
          label="Route link (optional)"
          type="url"
          placeholder="https://www.strava.com/…"
          errorMessage={errors.routeUrl?.message}
          {...register("routeUrl")}
        />
      </FormSection>

      <FormSection title="Registration">
        <Controller
          control={control}
          name="distanceOptions"
          render={({ field }) => (
            <MultiChoiceChips
              label="Distances (optional)"
              options={buildChoices(
                (distancesQuery.data ?? []).map((option) => option.label),
                chosenDistances,
              )}
              value={field.value}
              onValueChange={field.onChange}
              hint="Tick the distances runners can choose from. Leave all empty to skip the question on the form."
              emptyMessage={
                distancesQuery.isPending
                  ? "Loading distances…"
                  : "No distances yet. Use “Manage distances and pace groups” to add some."
              }
              errorMessage={errors.distanceOptions?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="paceGroups"
          render={({ field }) => (
            <MultiChoiceChips
              label="Pace groups (optional)"
              options={buildChoices(
                (paceGroupsQuery.data ?? []).map((option) => option.name),
                chosenPaceGroups,
              )}
              value={field.value}
              onValueChange={field.onChange}
              hint="Tick the pace groups runners can choose from. Leave all empty to skip the question on the form."
              emptyMessage={
                paceGroupsQuery.isPending
                  ? "Loading pace groups…"
                  : "No pace groups yet. Use “Manage distances and pace groups” to add some."
              }
              errorMessage={errors.paceGroups?.message}
            />
          )}
        />
        <div>
          <Button variant="secondary" size="small" onClick={() => setIsManagingOptions(true)}>
            <Settings2 aria-hidden="true" className="size-4" />
            Manage distances and pace groups
          </Button>
        </div>
        <TextField
          label="Capacity (optional)"
          inputMode="numeric"
          placeholder="For example 60"
          hint="Registration closes by itself when this many people have joined. Empty means no limit."
          errorMessage={errors.capacity?.message}
          {...register("capacity")}
        />
        <Controller
          control={control}
          name="registrationOpen"
          render={({ field }) => (
            <CheckboxField
              label="Registration is open"
              hint="Untick it to close registration by hand, even when there are spots left."
              checked={field.value}
              onCheckedChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </FormSection>

      <FormSection title="Images">
        <Controller
          control={control}
          name="banner"
          render={({ field }) => (
            <ImageUploadField
              label="Banner"
              purpose="weekly-run-banner"
              runDate={chosenRunDate}
              value={field.value}
              onChange={field.onChange}
              onBusyChange={trackUpload}
              hint="Needed before the run can be published. JPG, PNG or WebP, up to 10 MB."
            />
          )}
        />
        <Controller
          control={control}
          name="meetingMap"
          render={({ field }) => (
            <ImageUploadField
              label="Meeting point map (optional)"
              purpose="weekly-run-map"
              runDate={chosenRunDate}
              value={field.value}
              onChange={field.onChange}
              onBusyChange={trackUpload}
              hint="JPG, PNG or WebP, up to 10 MB."
            />
          )}
        />
        <Controller
          control={control}
          name="routeMap"
          render={({ field }) => (
            <ImageUploadField
              label="Route map (optional)"
              purpose="weekly-run-map"
              runDate={chosenRunDate}
              value={field.value}
              onChange={field.onChange}
              onBusyChange={trackUpload}
              hint="JPG, PNG or WebP, up to 10 MB."
            />
          )}
        />
      </FormSection>

      {isManagingOptions ? <RunOptionsDialog onClose={() => setIsManagingOptions(false)} /> : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting || uploadsInProgress > 0}>
          {isSubmitting
            ? "Saving…"
            : uploadsInProgress > 0
              ? "Waiting for the upload…"
              : runBeingEdited
                ? "Save changes"
                : "Create run"}
        </Button>
      </div>
    </form>
  );
}
