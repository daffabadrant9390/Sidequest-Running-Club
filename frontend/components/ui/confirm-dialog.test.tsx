import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ConfirmDialog } from "./confirm-dialog";

function renderDialog(onConfirm: () => Promise<void>, onClose = jest.fn()) {
  render(
    <ConfirmDialog
      title="Archive run"
      description="It will disappear."
      confirmLabel="Archive"
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  );
  return { onClose };
}

describe("ConfirmDialog", () => {
  it("explains what will happen", () => {
    renderDialog(jest.fn());

    expect(screen.getByRole("dialog", { name: "Archive run" })).toHaveAccessibleDescription(
      "It will disappear.",
    );
  });

  it("runs the action and waits for it to finish", async () => {
    let finish: () => void = () => undefined;
    const onConfirm = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    renderDialog(onConfirm);

    await userEvent.click(screen.getByRole("button", { name: "Archive" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Working…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    finish();
    await waitFor(() => expect(screen.getByRole("button", { name: "Archive" })).toBeEnabled());
  });

  it("closes with Cancel without running the action", async () => {
    const onConfirm = jest.fn();
    const { onClose } = renderDialog(onConfirm);

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
