import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { SelectField } from "./select-field";
import { chooseListOption } from "./test-support/choose-form-options";

const options = [
  { value: "member", label: "Member" },
  { value: "admin", label: "Admin" },
];

function Harness({ onValueChange }: { onValueChange?: (value: string) => void }) {
  const [value, setValue] = useState<string | undefined>("member");
  return (
    <SelectField
      label="Role"
      options={options}
      value={value}
      onValueChange={(newValue) => {
        setValue(newValue);
        onValueChange?.(newValue);
      }}
    />
  );
}

describe("SelectField", () => {
  it("connects the label, the hint and the error to the drop-down", () => {
    render(
      <SelectField
        label="Role"
        options={options}
        value="member"
        onValueChange={() => undefined}
        hint="Pick one."
        errorMessage="Choose."
      />,
    );

    const trigger = screen.getByLabelText("Role");
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAccessibleDescription("Pick one. Choose.");
    expect(screen.getByRole("alert")).toHaveTextContent("Choose.");
  });

  it("shows the chosen option and lets the person choose another one", async () => {
    const onValueChange = jest.fn();
    render(<Harness onValueChange={onValueChange} />);

    expect(screen.getByLabelText("Role")).toHaveTextContent("Member");
    await chooseListOption(screen.getByLabelText("Role"), "Admin");

    expect(onValueChange).toHaveBeenCalledWith("admin");
    expect(screen.getByLabelText("Role")).toHaveTextContent("Admin");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("can be changed with the keyboard", async () => {
    const onValueChange = jest.fn();
    render(<Harness onValueChange={onValueChange} />);

    screen.getByLabelText("Role").focus();
    await userEvent.keyboard("{Enter}{ArrowDown}{Enter}");

    expect(onValueChange).toHaveBeenCalledWith("admin");
  });

  it("shows the placeholder while nothing is chosen", () => {
    render(
      <SelectField
        label="Role"
        options={options}
        value={undefined}
        onValueChange={() => undefined}
        placeholder="Pick a role"
      />,
    );

    expect(screen.getByLabelText("Role")).toHaveTextContent("Pick a role");
  });

  it("cannot be opened while disabled and has no hint or error text when there is none", async () => {
    render(
      <SelectField
        label="Role"
        options={options}
        value="member"
        onValueChange={() => undefined}
        disabled
      />,
    );

    await userEvent.click(screen.getByLabelText("Role"));

    expect(screen.getByLabelText("Role")).toBeDisabled();
    expect(screen.getByLabelText("Role")).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("tells the form when the person leaves the field", async () => {
    const onBlur = jest.fn();
    render(
      <SelectField
        label="Role"
        options={options}
        value="member"
        onValueChange={() => undefined}
        onBlur={onBlur}
      />,
    );

    screen.getByLabelText("Role").focus();
    await userEvent.tab();

    expect(onBlur).toHaveBeenCalled();
  });
});
