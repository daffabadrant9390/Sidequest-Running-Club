import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { FilterPanel } from "./filter-panel";

function renderPanel(props: Partial<Parameters<typeof FilterPanel>[0]> = {}) {
  const onApply = jest.fn();
  const onClear = jest.fn();
  render(
    <FilterPanel
      appliedFilterCount={0}
      hasPendingChanges={false}
      onApply={onApply}
      onClear={onClear}
      {...props}
    >
      <label>
        Tag
        <input />
      </label>
    </FilterPanel>,
  );
  return { onApply, onClear };
}

describe("FilterPanel", () => {
  it("is open at first and lets the inputs be used", () => {
    renderPanel();

    expect(screen.getByRole("button", { name: /Filters/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByLabelText("Tag")).toBeEnabled();
  });

  it("closes and opens again, and keeps the inputs out of reach while closed", async () => {
    renderPanel();
    const toggle = screen.getByRole("button", { name: /Filters/ });

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByLabelText("Tag").closest("[inert]")).not.toBeNull();

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText("Tag").closest("[inert]")).toBeNull();
  });

  it("can start closed and use another title", () => {
    renderPanel({ defaultOpen: false, title: "Gallery filters" });

    expect(screen.getByRole("button", { name: /Gallery filters/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("shows how many filters are applied", () => {
    renderPanel({ appliedFilterCount: 2 });

    expect(screen.getByText("2 applied")).toBeInTheDocument();
  });

  it("applies the filters with the button and with Enter", async () => {
    const { onApply } = renderPanel();

    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(onApply).toHaveBeenCalledTimes(1);
    await userEvent.type(screen.getByLabelText("Tag"), "{Enter}");
    expect(onApply).toHaveBeenCalledTimes(2);
  });

  it("clears the inputs without applying", async () => {
    const { onApply, onClear } = renderPanel();

    await userEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
  });

  it("tells the admin when the inputs are not applied yet", () => {
    renderPanel({ hasPendingChanges: true });

    expect(screen.getByRole("status")).toHaveTextContent("Not applied yet");
  });

  it("says nothing about pending changes when there are none", () => {
    renderPanel();

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
