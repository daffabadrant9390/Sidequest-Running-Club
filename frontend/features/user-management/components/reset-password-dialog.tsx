"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/api-error";

import { resetPasswordFormSchema, type ResetPasswordFormValues } from "../api/user-form-schemas";
import { resetUserPassword } from "../api/user-management-api";
import type { ManagedUser } from "../api/user-management-schemas";
import { USERS_QUERY_KEY } from "../hooks/use-user-list";
import { useUserDialogStore } from "../store/user-dialog-store";
import { TemporaryPasswordField } from "./temporary-password-field";

/** Sets a new temporary password for someone who is locked out. */
export function ResetPasswordDialog({ user }: { user: ManagedUser }) {
  const queryClient = useQueryClient();
  const closeDialog = useUserDialogStore((state) => state.closeDialog);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { temporaryPassword: "" },
  });
  const temporaryPassword = useWatch({ control, name: "temporaryPassword" });

  const submitForm = handleSubmit(async ({ temporaryPassword }) => {
    try {
      await resetUserPassword(user.id, temporaryPassword);
      toast.success(
        `New temporary password set for ${user.displayName}. Share it with them by hand.`,
      );
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      closeDialog();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  return (
    <Dialog
      title="Reset password"
      description={`Set a new temporary password for ${user.displayName}. They must choose their own password the next time they sign in.`}
      onClose={closeDialog}
    >
      <form onSubmit={submitForm} noValidate className="flex flex-col gap-4">
        <TemporaryPasswordField
          currentValue={temporaryPassword}
          onGenerate={(generatedPassword) =>
            setValue("temporaryPassword", generatedPassword, {
              shouldValidate: true,
              shouldDirty: true,
            })
          }
          errorMessage={errors.temporaryPassword?.message}
          {...register("temporaryPassword")}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={closeDialog} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Set password"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
