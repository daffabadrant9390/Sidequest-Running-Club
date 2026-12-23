import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { ComboboxField } from "./combobox-field";
import { chooseListOption } from "./test-support/choose-form-options";

const options = [
  { value: "id", label: "Indonesia", description: "+62" },
  { value: "sg", label: "Singapore", description: "+65" },
  { value: "my", label: "Malaysia", description: "+60", keywords: ["Malay"] },
];

function Harness({ initialValue }: { initialValue?: string }) {
  const [value, setValue] = useState<string | undefined>(initialValue);
  return (
    <ComboboxField
      label="Country"
      options={options}
      value={value}
      onValueChange={setValue}
      placeholder="Choose a country"
    />
  );
}

describe("ComboboxField", () => {
  it("shows the placeholder, then the option the person chose", async () => {
    render(<Harness />);
    expect(screen.getByLabelText("Country")).toHaveTextContent("Choose a country");

    await chooseListOption(screen.getByLabelText("Country"), /^Singapore/);

    expect(screen.getByLabelText("Country")).toHaveTextContent("Singapore");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("narrows the list down while the person types", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Country"));
    await userEvent.type(screen.getByRole("combobox", { name: "Search…" }), "sing");

    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: /Singapore/ })).toBeInTheDocument();
  });

  it("also finds an option by its description or its extra keywords", async () => {
    render(<Harness />);
    await userEvent.click(screen.getByLabelText("Country"));
    const searchBox = screen.getByRole("combobox", { name: "Search…" });

    await userEvent.type(searchBox, "+62");
    expect(screen.getByRole("option", { name: /Indonesia/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Singapore/ })).not.toBeInTheDocument();

    await userEvent.clear(searchBox);
    await userEvent.type(searchBox, "malay");
    expect(screen.getByRole("option", { name: /Malaysia/ })).toBeInTheDocument();
  });

  it("says so when nothing matches", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Country"));
    await userEvent.type(screen.getByRole("combobox", { name: "Search…" }), "zzzz");

    expect(screen.getByText("Nothing matches your search.")).toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("can be used with the keyboard only", async () => {
    render(<Harness />);

    screen.getByLabelText("Country").focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("mala{Enter}");

    expect(screen.getByLabelText("Country")).toHaveTextContent("Malaysia");
  });

  it("marks the chosen option when the list is opened again", async () => {
    render(<Harness initialValue="id" />);

    await userEvent.click(screen.getByLabelText("Country"));

    expect(screen.getByRole("option", { name: /Indonesia/ })).toContainElement(
      screen.getByLabelText("Selected"),
    );
  });

  it("closes the list with the escape key", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Country"));
    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("connects the hint and the error, and cannot be opened while disabled", async () => {
    const onBlur = jest.fn();
    render(
      <ComboboxField
        label="Country"
        options={options}
        value={undefined}
        onValueChange={() => undefined}
        hint="Pick one."
        errorMessage="Choose a country."
        searchPlaceholder="Find a country"
        emptyMessage="No country."
        onBlur={onBlur}
        disabled
      />,
    );

    expect(screen.getByLabelText("Country")).toHaveAccessibleDescription(
      "Pick one. Choose a country.",
    );
    expect(screen.getByLabelText("Country")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a country.");
    await userEvent.click(screen.getByLabelText("Country"));
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("tells the form when the person leaves the field", async () => {
    const onBlur = jest.fn();
    render(
      <ComboboxField
        label="Country"
        options={options}
        value="id"
        onValueChange={() => undefined}
        onBlur={onBlur}
      />,
    );

    screen.getByLabelText("Country").focus();
    await userEvent.tab();

    expect(onBlur).toHaveBeenCalled();
  });
});
