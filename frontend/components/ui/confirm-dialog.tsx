"use client";

import { useState } from "react";

import { Button } from "./button";
import { Dialog } from "./dialog";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  /** Runs when the person confirms. Close the dialog yourself when it succeeds. */
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Asks "are you sure?" before something that cannot be undone. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [isWorking, setIsWorking] = useState(false);

  const confirm = async () => {
    setIsWorking(true);
    try {
      await onConfirm();
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <Dialog title={title} description={description} onClose={onClose}>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose} disabled={isWorking}>
          Cancel
        </Button>
        <Button variant="danger" onClick={confirm} disabled={isWorking}>
          {isWorking ? "Working…" : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
