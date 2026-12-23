import { buildManagedUser } from "../test-support/build-managed-user";
import { useUserDialogStore } from "./user-dialog-store";

const person = buildManagedUser();

beforeEach(() => {
  useUserDialogStore.getState().closeDialog();
});

describe("user dialog store", () => {
  it("starts with no dialog open", () => {
    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" });
  });

  it("opens each dialog for the right person and closes it again", () => {
    const store = useUserDialogStore.getState();

    store.openCreateDialog();
    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "create" });

    store.openEditDialog(person);
    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "edit", user: person });

    store.openResetPasswordDialog(person);
    expect(useUserDialogStore.getState().openDialog).toEqual({
      kind: "reset-password",
      user: person,
    });

    store.openDeleteDialog(person);
    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "delete", user: person });

    store.closeDialog();
    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" });
  });
});
