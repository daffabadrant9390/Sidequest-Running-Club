import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { FocusPointPicker } from "./focus-point-picker";

describe("FocusPointPicker", () => {
  it("marks the chosen square and reports a new choice", async () => {
    const onChange = jest.fn();
    render(<FocusPointPicker focusX={50} focusY={50} onChange={onChange} />);

    expect(screen.getByRole("radio", { name: "Focus centre" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Focus top left" })).not.toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: "Focus bottom right" }));
    expect(onChange).toHaveBeenCalledWith({ focusX: 100, focusY: 100 });

    await userEvent.click(screen.getByRole("radio", { name: "Focus middle left" }));
    expect(onChange).toHaveBeenLastCalledWith({ focusX: 0, focusY: 50 });
  });
});
