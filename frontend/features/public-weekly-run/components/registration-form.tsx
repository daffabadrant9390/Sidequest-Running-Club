"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ChoiceChips } from "@/components/ui/choice-chips";
import { TextareaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { ApiError } from "@/lib/api/api-error";

import { submitRegistration } from "../api/public-weekly-run-api";
import {
  createRegistrationFormSchema,
  toRegistrationPayload,
  type RegistrationFormValues,
} from "../api/registration-form-schema";
import { NEXT_PUBLISHED_RUN_QUERY_KEY } from "../hooks/use-next-published-run";

/** The server says the form is closed, or the run is gone: the page must stop offering the form. */
const CLOSED_ERROR_CODES = ["RUN_FULL", "REGISTRATION_CLOSED", "RUN_NOT_FOUND"];

const FIRST_TIME_OPTIONS = [
  { value: "yes", label: "Yes, first time" },
  { value: "no", label: "I've run with you" },
];

interface RegistrationFormProps {
  run: Run;
  onRegistered: (result: { fullName: string; wasAlreadyRegistered: boolean }) => void;
}

function toChoiceOptions(labels: string[]) {
  return labels.map((label) => ({ value: label, label }));
}

/** The weekly registration form. Checks every answer before it sends, and again on the server. */
export function RegistrationForm({ run, onRegistered }: RegistrationFormProps) {
  const queryClient = useQueryClient();
  const asksForDistance = run.distanceOptions.length > 0;
  const asksForPaceGroup = run.paceGroups.length > 0;
  const formSchema = useMemo(
    () => createRegistrationFormSchema({ asksForDistance, asksForPaceGroup }),
    [asksForDistance, asksForPaceGroup],
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      whatsappNumber: "",
      instagramHandle: "",
      distance: "",
      paceGroup: "",
      note: "",
    },
  });

  const submitForm = handleSubmit(async (values) => {
    try {
      const { registration, wasAlreadyRegistered } = await submitRegistration(
        run.id,
        toRegistrationPayload(values),
      );
      onRegistered({ fullName: registration.fullName, wasAlreadyRegistered });
      toast.success(
        wasAlreadyRegistered
          ? "This WhatsApp number is already registered for this run."
          : "You are in! See you at the titik kumpul.",
      );
      void queryClient.invalidateQueries({ queryKey: NEXT_PUBLISHED_RUN_QUERY_KEY });
    } catch (error) {
      if (error instanceof ApiError && CLOSED_ERROR_CODES.includes(error.errorCode)) {
        void queryClient.invalidateQueries({ queryKey: NEXT_PUBLISHED_RUN_QUERY_KEY });
      }
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  return (
    <form onSubmit={submitForm} noValidate className="flex flex-col gap-5">
      <TextField
        label="Full name"
        autoComplete="name"
        placeholder="Your name"
        errorMessage={errors.fullName?.message}
        {...register("fullName")}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="WhatsApp"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="08xx xxxx xxxx"
          errorMessage={errors.whatsappNumber?.message}
          {...register("whatsappNumber")}
        />
        <TextField
          label="Instagram (optional)"
          autoCapitalize="none"
          autoCorrect="off"
          placeholder="@username"
          errorMessage={errors.instagramHandle?.message}
          {...register("instagramHandle")}
        />
      </div>
      {asksForDistance ? (
        <Controller
          control={control}
          name="distance"
          render={({ field }) => (
            <ChoiceChips
              label="Distance"
              options={toChoiceOptions(run.distanceOptions)}
              value={field.value}
              onValueChange={field.onChange}
              errorMessage={errors.distance?.message}
            />
          )}
        />
      ) : null}
      {asksForPaceGroup ? (
        <Controller
          control={control}
          name="paceGroup"
          render={({ field }) => (
            <ChoiceChips
              label="Pace group"
              options={toChoiceOptions(run.paceGroups)}
              value={field.value}
              onValueChange={field.onChange}
              errorMessage={errors.paceGroup?.message}
            />
          )}
        />
      ) : null}
      <Controller
        control={control}
        name="firstTime"
        render={({ field }) => (
          <ChoiceChips
            label="First time with Sidequest?"
            options={FIRST_TIME_OPTIONS}
            value={field.value ?? ""}
            onValueChange={field.onChange}
            errorMessage={errors.firstTime?.message}
          />
        )}
      />
      <TextareaField
        label="Anything we should know?"
        placeholder="Injury, bringing a friend, and so on"
        maxLength={500}
        errorMessage={errors.note?.message}
        {...register("note")}
      />
      <Button type="submit" size="regular" disabled={isSubmitting} className="min-h-[54px]">
        {isSubmitting ? "Sending…" : "Count me in"}
      </Button>
    </form>
  );
}
