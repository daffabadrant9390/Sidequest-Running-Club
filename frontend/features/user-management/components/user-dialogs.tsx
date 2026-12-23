"use client";

import { useCurrentUser } from "@/features/authentication/hooks/use-current-user";

import { useUserDialogStore } from "../store/user-dialog-store";
import { DeleteUserDialog } from "./delete-user-dialog";
import { ResetPasswordDialog } from "./reset-password-dialog";
import { UserFormDialog } from "./user-form-dialog";

/** Shows whichever dialog the store says is open. Each dialog starts with a fresh form. */
export function UserDialogs() {
  const openDialog = useUserDialogStore((state) => state.openDialog);
  const { data: currentUser } = useCurrentUser();

  switch (openDialog.kind) {
    case "create":
      return <UserFormDialog mode="create" />;
    case "edit":
      return (
        <UserFormDialog
          key={openDialog.user.id}
          mode="edit"
          userToEdit={openDialog.user}
          isEditingOwnAccount={openDialog.user.id === currentUser?.id}
        />
      );
    case "reset-password":
      return <ResetPasswordDialog key={openDialog.user.id} user={openDialog.user} />;
    case "delete":
      return <DeleteUserDialog key={openDialog.user.id} user={openDialog.user} />;
    case "none":
      return null;
  }
}
