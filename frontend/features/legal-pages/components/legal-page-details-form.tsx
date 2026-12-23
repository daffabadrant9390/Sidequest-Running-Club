"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/api-error";

import { saveLegalPageDetails } from "../api/legal-page-api";
import type { LegalPage } from "../api/legal-page-schemas";
import {
  legalPageDetailsFormSchema,
  type LegalPageDetailsFormValues,
} from "../api/legal-section-form-schemas";
import { LEGAL_PAGE_QUERY_KEY } from "../hooks/use-legal-page";

interface LegalPageDetailsFormProps {
  page: LegalPage;
  sectionCount: number;
}

/** The title and the short text at the top of the page, and whether visitors can see the page. */
export function LegalPageDetailsForm({ page, sectionCount }: LegalPageDetailsFormProps) {
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<LegalPageDetailsFormValues>({
    resolver: zodResolver(legalPageDetailsFormSchema),
    defaultValues: {
      title: page.title,
      description: page.description ?? "",
      published: page.published,
    },
  });
  const wantsToPublish = useWatch({ control, name: "published" });

  const saveDetails = handleSubmit(async (values) => {
    try {
      const savedPage = await saveLegalPageDetails(page.kind, {
        title: values.title,
        description: values.description === "" ? null : values.description,
        published: values.published,
      });
      await queryClient.invalidateQueries({ queryKey: [...LEGAL_PAGE_QUERY_KEY, page.kind] });
      reset({
        title: savedPage.title,
        description: savedPage.description ?? "",
        published: savedPage.published,
      });
      toast.success("Saved the page details. The website shows them right away.");
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  return (
    <form
      onSubmit={saveDetails}
      noValidate
      className="flex flex-col gap-4 rounded-(--radius-card) border border-border bg-card p-4 sm:p-5"
    >
      <h2 className="font-heading text-lg uppercase">Page details</h2>
      <TextField
        label="Title"
        errorMessage={errors.title?.message}
        hint="Shown as the big title at the top of the page."
        {...register("title")}
      />
      <TextareaField
        label="Short description"
        rows={3}
        errorMessage={errors.description?.message}
        hint="One or two sentences under the title. Optional."
        {...register("description")}
      />
      <Controller
        control={control}
        name="published"
        render={({ field }) => (
          <CheckboxField
            label="Published"
            hint="Until this is on, and the page has at least one section, visitors see a notice that the content will be ready soon."
            checked={field.value}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
      {wantsToPublish && sectionCount === 0 ? (
        <p role="status" className="rounded-lg bg-warning-surface px-3 py-2 text-sm text-warning">
          This page has no sections yet, so visitors still see the “ready soon” notice. Add a
          section below.
        </p>
      ) : null}
      <div className="flex justify-end">
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saving…" : "Save details"}
        </Button>
      </div>
    </form>
  );
}
