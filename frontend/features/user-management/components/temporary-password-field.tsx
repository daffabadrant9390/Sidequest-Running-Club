"use client";

import type { ComponentProps } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { generateTemporaryPassword } from "@/lib/generate-temporary-password";

interface TemporaryPasswordFieldProps extends Omit<
  ComponentProps<typeof TextField>,
  "label" | "type" | "hint"
> {
  currentValue: string;
  onGenerate: (generatedPassword: string) => void;
}

/**
 * The password an admin hands to someone by hand. It is shown as plain text on purpose, because the
 * admin has to read it out or copy it. Generate makes a strong one, Copy puts it on the clipboard.
 */
export function TemporaryPasswordField({
  currentValue,
  onGenerate,
  ...textFieldProps
}: TemporaryPasswordFieldProps) {
  const copyPassword = async () => {
    if (!currentValue) {
      toast.error("Enter or generate a password first.");
      return;
    }
    try {
      await navigator.clipboard.writeText(currentValue);
      toast.success("Password copied.");
    } catch {
      toast.error("We could not copy the password. Select it and copy it by hand.");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <TextField
        label="Temporary password"
        type="text"
        autoComplete="off"
        spellCheck={false}
        hint="Share it with them by hand. They must choose a new password when they first sign in."
        {...textFieldProps}
      />
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="small"
          onClick={() => onGenerate(generateTemporaryPassword())}
        >
          Generate
        </Button>
        <Button variant="secondary" size="small" onClick={copyPassword}>
          Copy
        </Button>
      </div>
    </div>
  );
}
