import { create } from "zustand";

import type { ManagedUser } from "../api/user-management-schemas";

export type OpenUserDialog =
  | { kind: "none" }
  | { kind: "create" }
  | { kind: "edit"; user: ManagedUser }
  | { kind: "reset-password"; user: ManagedUser }
  | { kind: "delete"; user: ManagedUser };

interface UserDialogStore {
  openDialog: OpenUserDialog;
  openCreateDialog: () => void;
  openEditDialog: (user: ManagedUser) => void;
  openResetPasswordDialog: (user: ManagedUser) => void;
  openDeleteDialog: (user: ManagedUser) => void;
  closeDialog: () => void;
}

/** Which dialog of the User management screen is open, and for whom. */
export const useUserDialogStore = create<UserDialogStore>((set) => ({
  openDialog: { kind: "none" },
  openCreateDialog: () => set({ openDialog: { kind: "create" } }),
  openEditDialog: (user) => set({ openDialog: { kind: "edit", user } }),
  openResetPasswordDialog: (user) => set({ openDialog: { kind: "reset-password", user } }),
  openDeleteDialog: (user) => set({ openDialog: { kind: "delete", user } }),
  closeDialog: () => set({ openDialog: { kind: "none" } }),
}));
