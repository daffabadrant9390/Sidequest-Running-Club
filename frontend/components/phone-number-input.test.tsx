import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { PhoneNumberInput } from "./phone-number-input";
import { chooseListOption } from "@/components/ui/test-support/choose-form-options";

function Harness({ initialValue }: { initialValue?: string }) {
  const [value, setValue] = useState<string | undefined>(initialValue);
  return (
    <>
      <PhoneNumberInput
        label="Phone number"
        value={value}
        onChange={setValue}
        hint="With country code."
        errorMessage={value === "+1" ? "Too short." : undefined}
      />
      <output data-testid="value">{value ?? "empty"}</output>
    </>
  );
}

describe("PhoneNumberInput", () => {
  it("has a label, a hint and a country picker", () => {
    render(<Harness />);

    expect(screen.getByLabelText("Phone number")).toBeInTheDocument();
    expect(screen.getByText("With country code.")).toBeInTheDocument();
    expect(screen.getByLabelText("Phone number: country")).toBeInTheDocument();
  });

  it("reports the full number in the international format", async () => {
    render(<Harness />);

    await userEvent.type(screen.getByLabelText("Phone number"), "812 3456 789");

    expect(screen.getByTestId("value")).toHaveTextContent("+628123456789");
  });

  it("changes the country code when another country is picked", async () => {
    render(<Harness />);

    await chooseListOption(screen.getByLabelText("Phone number: country"), /^Singapore/);
    await userEvent.type(screen.getByLabelText("Phone number"), "61234567");

    expect(screen.getByTestId("value")).toHaveTextContent("+6561234567");
  });

  it("shows an existing number", () => {
    render(<Harness initialValue="+14155552671" />);

    expect(screen.getByLabelText("Phone number")).toHaveValue("+1 415 555 2671");
  });

  it("clears the value when the number is erased", async () => {
    render(<Harness initialValue="+628123456789" />);

    await userEvent.clear(screen.getByLabelText("Phone number"));

    expect(screen.getByTestId("value")).toHaveTextContent("empty");
  });

  it("works without a hint, shows an error and can be disabled", () => {
    render(
      <PhoneNumberInput
        label="Phone"
        value="+628123456789"
        onChange={() => undefined}
        errorMessage="Enter a valid number."
        defaultCountry="SG"
        disabled
      />,
    );

    expect(screen.getByLabelText("Phone")).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid number.");
    expect(screen.getByLabelText("Phone")).toHaveAccessibleDescription("Enter a valid number.");
  });
});
