import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Images } from "lucide-react";

import { EmptyState, ErrorState } from "./state-panels";

describe("ErrorState", () => {
  it("says what went wrong and retries on request", async () => {
    const onRetry = jest.fn();
    render(<ErrorState message="We could not load the runs." onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("We could not load the runs.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("EmptyState", () => {
  it("shows the message, and the hint and action when given", () => {
    render(
      <EmptyState
        icon={Images}
        message="The gallery is empty."
        hint="Upload a photo to start."
        action={<button type="button">Upload</button>}
      />,
    );

    expect(screen.getByText("The gallery is empty.")).toBeInTheDocument();
    expect(screen.getByText("Upload a photo to start.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();
  });

  it("shows only the message by default", () => {
    render(<EmptyState icon={Images} message="Nothing here." />);

    expect(screen.getByText("Nothing here.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
