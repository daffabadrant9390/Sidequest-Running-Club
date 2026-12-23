"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useQueryClient } from "@tanstack/react-query";
import { GripVertical } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/api-error";
import { joinClassNames } from "@/lib/class-names";

import { reorderLegalSections } from "../api/legal-page-api";
import type { LegalPageKind, LegalSection } from "../api/legal-page-schemas";
import { LEGAL_PAGE_QUERY_KEY } from "../hooks/use-legal-page";

function SortableSectionRow({ section, position }: { section: LegalSection; position: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={joinClassNames(
        "flex items-center gap-3 rounded-xl border border-border bg-card p-2",
        isDragging ? "relative z-10 shadow-lg" : "",
      )}
    >
      <button
        type="button"
        aria-label={`Move ${section.title}`}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-soft-surface hover:text-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" className="size-5" />
      </button>
      <span className="w-6 shrink-0 font-semibold text-accent">{position}.</span>
      <span className="min-w-0 truncate font-semibold">{section.title}</span>
    </li>
  );
}

interface LegalSectionsSortDialogProps {
  kind: LegalPageKind;
  sections: LegalSection[];
  onClose: () => void;
}

/** Drag the sections into a new order. Nothing changes on the website until "Save order". */
export function LegalSectionsSortDialog({ kind, sections, onClose }: LegalSectionsSortDialogProps) {
  const queryClient = useQueryClient();
  const [arrangedSections, setArrangedSections] = useState(sections);
  const [isSaving, setIsSaving] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const hasChanges = arrangedSections.some((section, index) => section.id !== sections[index]?.id);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }
    const fromIndex = arrangedSections.findIndex((section) => section.id === active.id);
    const toIndex = arrangedSections.findIndex((section) => section.id === over.id);
    setArrangedSections(arrayMove(arrangedSections, fromIndex, toIndex));
  };

  const saveOrder = async () => {
    setIsSaving(true);
    try {
      await reorderLegalSections(
        kind,
        arrangedSections.map((section) => section.id),
      );
      await queryClient.invalidateQueries({ queryKey: [...LEGAL_PAGE_QUERY_KEY, kind] });
      toast.success("Saved the new order.");
      onClose();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title="Sort sections"
      description="Drag the handle of a section to move it. The new order is only used after you press Save order."
      onClose={onClose}
    >
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={arrangedSections.map((section) => section.id)}
          strategy={verticalListSortingStrategy}
        >
          <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
            {arrangedSections.map((section, index) => (
              <SortableSectionRow key={section.id} section={section} position={index + 1} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button variant="success" disabled={!hasChanges || isSaving} onClick={saveOrder}>
          {isSaving ? "Saving…" : "Save order"}
        </Button>
      </div>
    </Dialog>
  );
}
