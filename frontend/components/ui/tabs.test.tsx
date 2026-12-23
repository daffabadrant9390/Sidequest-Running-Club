import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { Tabs } from "./tabs";

function Harness() {
  const [value, setValue] = useState("details");
  return (
    <Tabs
      label="Sections"
      value={value}
      onValueChange={setValue}
      tabs={[
        { value: "details", label: "Details", content: <p>Details content</p> },
        { value: "people", label: "People", content: <p>People content</p> },
      ]}
    />
  );
}

describe("Tabs", () => {
  it("shows only the content of the open tab", () => {
    render(<Harness />);

    expect(screen.getByRole("tablist", { name: "Sections" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Details" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Details content")).toBeInTheDocument();
    expect(screen.queryByText("People content")).not.toBeInTheDocument();
  });

  it("switches tab with a click", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole("tab", { name: "People" }));

    expect(screen.getByText("People content")).toBeInTheDocument();
    expect(screen.queryByText("Details content")).not.toBeInTheDocument();
  });
});
