"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/api-error";

import { createLegalSection, updateLegalSection } from "../api/legal-page-api";
import type { LegalPageKind, LegalSection } from "../api/legal-page-schemas";
import {
  legalSectionFormSchema,
  toLegalSectionFormValues,
  type LegalSectionFormValues,
} from "../api/legal-section-form-schemas";
import { LEGAL_PAGE_QUERY_KEY } from "../hooks/use-legal-page";

interface LegalSectionDialogProps {
  kind: LegalPageKind;
  /** The section to change. Leave it out to add a new one. */
  section?: LegalSection;
  onClose: () => void;
}

/** Adds a section to a legal page or changes one. The body is written in the rich text editor. */
export function LegalSectionDialog({ kind, section, onClose }: LegalSectionDialogProps) {
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LegalSectionFormValues>({
    resolver: zodResolver(legalSectionFormSchema),
    defaultValues: toLegalSectionFormValues(section),
  });

  const saveSection = handleSubmit(async (values) => {
    try {
      if (section) {
        await updateLegalSection(kind, section.id, {
          title: values.title,
          bodyHtml: values.bodyHtml,
          ...(values.slug !== "" ? { slug: values.slug } : {}),
        });
      } else {
        await createLegalSection(kind, {
          title: values.title,
          bodyHtml: values.bodyHtml,
          ...(values.slug !== "" ? { slug: values.slug } : {}),
        });
      }
      await queryClient.invalidateQueries({ queryKey: [...LEGAL_PAGE_QUERY_KEY, kind] });
      toast.success(section ? "Saved the section." : "Added the section.");
      onClose();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  return (
    <Dialog title={section ? "Edit section" : "Add section"} size="wide" onClose={onClose}>
      <form onSubmit={saveSection} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="Title"
            placeholder="Data we collect"
            errorMessage={errors.title?.message}
            {...register("title")}
          />
          <TextField
            label="Slug (optional)"
            placeholder="data-we-collect"
            hint="The link of this section in the table of contents. Made from the title when empty."
            errorMessage={errors.slug?.message}
            {...register("slug")}
          />
        </div>
        <Controller
          control={control}
          name="bodyHtml"
          render={({ field }) => (
            <RichTextEditor
              label="Text"
              value={field.value}
              onChange={field.onChange}
              errorMessage={errors.bodyHtml?.message}
              hint="Use the toolbar for bold, italic, lists, headings, links and line breaks (Shift+Enter). You can also paste HTML in “HTML source”."
            />
          )}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save section"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
