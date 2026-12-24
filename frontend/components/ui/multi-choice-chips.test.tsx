import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { MultiChoiceChips } from "./multi-choice-chips";

const options = [
  { value: "5K", label: "5K" },
  { value: "10K", label: "10K" },
];

describe("MultiChoiceChips", () => {
  it("shows which options are chosen", () => {
    render(
      <MultiChoiceChips
        label="Distances"
        options={options}
        value={["5K"]}
        onValueChange={jest.fn()}
      />,
    );

    expect(screen.getByRole("group", { name: "Distances" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5K" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "10K" })).toHaveAttribute("aria-pressed", "false");
  });

  it("adds and removes a choice", async () => {
    const onValueChange = jest.fn();
    render(
      <MultiChoiceChips
        label="Distances"
        options={options}
        value={["5K"]}
        onValueChange={onValueChange}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "10K" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["5K", "10K"]);
    await userEvent.click(screen.getByRole("button", { name: "5K" }));
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("shows the hint, the error and the message for no options", () => {
    render(
      <MultiChoiceChips
        label="Distances"
        options={[]}
        value={[]}
        onValueChange={jest.fn()}
        hint="Tick some."
        errorMessage="Too many."
        emptyMessage="Nothing yet."
      />,
    );

    expect(screen.getByText("Tick some.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Too many.");
    expect(screen.getByText("Nothing yet.")).toBeInTheDocument();
  });
});
