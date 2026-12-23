"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

interface DialogProps {
  title: string;
  description?: string;
  /** Called when the person closes the dialog with the close button, Escape or a click outside. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * A modal dialog. It traps the keyboard focus, closes on Escape and gives the title and the
 * description to screen readers. Render it only while it should be open.
 */
export function Dialog({ title, description, onClose, children }: DialogProps) {
  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-black/60 p-4">
          <DialogPrimitive.Content
            {...(description ? {} : { "aria-describedby": undefined })}
            className="dialog-content relative w-full max-w-lg rounded-(--radius-card) border border-border bg-card p-6 text-foreground"
          >
            <DialogPrimitive.Title className="pr-10 font-heading text-xl uppercase">
              {title}
            </DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-2 text-sm text-muted-foreground">
                {description}
              </DialogPrimitive.Description>
            ) : null}
            <div className="mt-5">{children}</div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-soft-surface hover:text-foreground"
            >
              <X aria-hidden="true" className="size-5" />
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
