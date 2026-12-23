import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Dialog } from "./dialog";

describe("Dialog", () => {
  it("shows the title, the description and the content", () => {
    render(
      <Dialog title="Remove person" description="This cannot be undone." onClose={jest.fn()}>
        <p>Body</p>
      </Dialog>,
    );

    const dialog = screen.getByRole("dialog", { name: "Remove person" });
    expect(dialog).toHaveAccessibleDescription("This cannot be undone.");
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  it("works without a description", () => {
    render(
      <Dialog title="Plain" onClose={jest.fn()}>
        <p>Body</p>
      </Dialog>,
    );

    expect(screen.getByRole("dialog", { name: "Plain" })).not.toHaveAttribute("aria-describedby");
  });

  it("closes with the close button and with Escape", async () => {
    const onClose = jest.fn();
    render(
      <Dialog title="Plain" onClose={onClose}>
        <p>Body</p>
      </Dialog>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
