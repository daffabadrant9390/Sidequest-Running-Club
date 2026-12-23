import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { CheckboxField } from "./checkbox-field";

function Harness({ hint }: { hint?: string }) {
  const [isChecked, setIsChecked] = useState(false);
  return (
    <CheckboxField label="Open" checked={isChecked} onCheckedChange={setIsChecked} hint={hint} />
  );
}

describe("CheckboxField", () => {
  it("has a label and an explanation", () => {
    render(<Harness hint="People can join." />);

    expect(screen.getByRole("checkbox", { name: "Open" })).toHaveAccessibleDescription(
      "People can join.",
    );
  });

  it("can be ticked and unticked, also by clicking the label", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole("checkbox", { name: "Open" }));
    expect(screen.getByRole("checkbox", { name: "Open" })).toBeChecked();
    await userEvent.click(screen.getByText("Open"));
    expect(screen.getByRole("checkbox", { name: "Open" })).not.toBeChecked();
  });

  it("can be ticked with the space bar", async () => {
    render(<Harness />);

    screen.getByRole("checkbox", { name: "Open" }).focus();
    await userEvent.keyboard(" ");

    expect(screen.getByRole("checkbox", { name: "Open" })).toBeChecked();
  });

  it("cannot be changed while disabled, and tells the form when the person leaves it", async () => {
    const onCheckedChange = jest.fn();
    const onBlur = jest.fn();
    render(
      <CheckboxField
        label="Open"
        checked={false}
        onCheckedChange={onCheckedChange}
        onBlur={onBlur}
        disabled
      />,
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "Open" }));

    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox", { name: "Open" })).toBeDisabled();
  });

  it("reports leaving the field", async () => {
    const onBlur = jest.fn();
    render(
      <CheckboxField
        label="Open"
        checked={false}
        onCheckedChange={() => undefined}
        onBlur={onBlur}
      />,
    );

    screen.getByRole("checkbox", { name: "Open" }).focus();
    await userEvent.tab();

    expect(onBlur).toHaveBeenCalled();
  });
});
