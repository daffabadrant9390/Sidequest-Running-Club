"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/api-error";

import { deleteUser } from "../api/user-management-api";
import type { ManagedUser } from "../api/user-management-schemas";
import { USERS_QUERY_KEY } from "../hooks/use-user-list";
import { useUserDialogStore } from "../store/user-dialog-store";

/** Asks before removing someone, because they lose access straight away. */
export function DeleteUserDialog({ user }: { user: ManagedUser }) {
  const queryClient = useQueryClient();
  const closeDialog = useUserDialogStore((state) => state.closeDialog);
  const [isDeleting, setIsDeleting] = useState(false);

  const confirmDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteUser(user.id);
      toast.success(`${user.displayName} was removed.`);
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      closeDialog();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      title="Remove person"
      description={`${user.displayName} (${user.email}) will lose access to the dashboard straight away. This cannot be undone.`}
      onClose={closeDialog}
    >
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={closeDialog} disabled={isDeleting}>
          Cancel
        </Button>
        <Button variant="danger" onClick={confirmDelete} disabled={isDeleting}>
          {isDeleting ? "Removing…" : "Remove"}
        </Button>
      </div>
    </Dialog>
  );
}
