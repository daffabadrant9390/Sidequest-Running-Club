"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpDown, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/state-panels";
import { ApiError } from "@/lib/api/api-error";

import { deleteLegalSection } from "../api/legal-page-api";
import type { LegalPageKind, LegalSection } from "../api/legal-page-schemas";
import { LEGAL_PAGE_QUERY_KEY } from "../hooks/use-legal-page";
import { LegalSectionDialog } from "./legal-section-dialog";
import { LegalSectionsSortDialog } from "./legal-sections-sort-dialog";

type OpenDialog =
  | { type: "add" }
  | { type: "edit"; section: LegalSection }
  | { type: "delete"; section: LegalSection }
  | { type: "sort" }
  | null;

interface LegalSectionsPanelProps {
  kind: LegalPageKind;
  sections: LegalSection[];
}

/** The numbered sections of a legal page, with add, edit, delete and sort. */
export function LegalSectionsPanel({ kind, sections }: LegalSectionsPanelProps) {
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const closeDialog = () => setOpenDialog(null);

  const removeSection = async (section: LegalSection) => {
    try {
      await deleteLegalSection(kind, section.id);
      await queryClient.invalidateQueries({ queryKey: [...LEGAL_PAGE_QUERY_KEY, kind] });
      toast.success("Deleted the section.");
      closeDialog();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  };

  const addButton = (
    <Button onClick={() => setOpenDialog({ type: "add" })}>
      <Plus aria-hidden="true" className="mr-1.5 size-4" />
      Add section
    </Button>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg uppercase">Sections</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={sections.length < 2}
            onClick={() => setOpenDialog({ type: "sort" })}
          >
            <ArrowUpDown aria-hidden="true" className="mr-1.5 size-4" />
            Sort sections
          </Button>
          {addButton}
        </div>
      </div>

      {sections.length === 0 ? (
        <EmptyState
          icon={FileText}
          message="No sections yet."
          hint="Add the first section. Visitors see a “ready soon” notice until this page has a section and is published."
          action={addButton}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {sections.map((section, index) => (
            <li
              key={section.id}
              className="flex items-center gap-3 rounded-(--radius-card) border border-border bg-card p-4"
            >
              <span className="w-7 shrink-0 text-lg font-semibold text-accent">{index + 1}.</span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold">{section.title}</h3>
                <p className="truncate text-sm text-muted-foreground">#{section.slug}</p>
              </div>
              <Button
                variant="secondary"
                size="small"
                aria-label={`Edit ${section.title}`}
                onClick={() => setOpenDialog({ type: "edit", section })}
              >
                <Pencil aria-hidden="true" className="size-4" />
              </Button>
              <Button
                variant="danger"
                size="small"
                aria-label={`Delete ${section.title}`}
                onClick={() => setOpenDialog({ type: "delete", section })}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {openDialog?.type === "add" ? <LegalSectionDialog kind={kind} onClose={closeDialog} /> : null}
      {openDialog?.type === "edit" ? (
        <LegalSectionDialog kind={kind} section={openDialog.section} onClose={closeDialog} />
      ) : null}
      {openDialog?.type === "sort" ? (
        <LegalSectionsSortDialog kind={kind} sections={sections} onClose={closeDialog} />
      ) : null}
      {openDialog?.type === "delete" ? (
        <ConfirmDialog
          title="Delete this section?"
          description={`“${openDialog.section.title}” is removed from the page. This cannot be undone.`}
          confirmLabel="Delete section"
          onConfirm={() => removeSection(openDialog.section)}
          onClose={closeDialog}
        />
      ) : null}
    </section>
  );
}
