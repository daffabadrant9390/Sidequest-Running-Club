import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { PhoneNumberInput } from "./phone-number-input";

function Harness() {
  const [value, setValue] = useState<string | undefined>();
  return (
    <>
      <PhoneNumberInput label="Phone number" value={value} onChange={setValue} />
      <output data-testid="value">{value ?? "empty"}</output>
    </>
  );
}

describe("the country picker of the phone number field", () => {
  it("lists the countries with their calling codes, without an 'International' entry", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Phone number: country"));

    expect(screen.getByRole("option", { name: /^Indonesia\s*\+62/ })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /^Singapore\s*\+65/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /^International/ })).not.toBeInTheDocument();
  });

  it("finds a country by its name", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Phone number: country"));
    await userEvent.type(
      screen.getByRole("combobox", { name: "Search country or code" }),
      "austral",
    );

    expect(screen.getByRole("option", { name: /^Australia/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /^Indonesia/ })).not.toBeInTheDocument();
  });

  it("finds a country by its calling code and uses it for the number", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Phone number: country"));
    await userEvent.type(screen.getByRole("combobox", { name: "Search country or code" }), "+65");
    await userEvent.click(screen.getByRole("option", { name: /^Singapore/ }));
    await userEvent.type(screen.getByLabelText("Phone number"), "61234567");

    expect(screen.getByTestId("value")).toHaveTextContent("+6561234567");
  });

  it("cannot be opened while the field is disabled", async () => {
    render(
      <PhoneNumberInput label="Phone" value={undefined} onChange={() => undefined} disabled />,
    );

    await userEvent.click(screen.getByLabelText("Phone: country"));

    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });
});
