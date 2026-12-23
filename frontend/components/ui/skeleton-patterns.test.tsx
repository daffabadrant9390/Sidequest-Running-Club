import { render, screen } from "@testing-library/react";

import {
  AdminShellSkeleton,
  FormSkeleton,
  ImageGridSkeleton,
  MediaRowListSkeleton,
  MessageListSkeleton,
  OverviewSkeleton,
  PersonRowListSkeleton,
  RunDetailSkeleton,
} from "./skeleton-patterns";

function countPlaceholders(container: HTMLElement): number {
  return container.querySelectorAll(".skeleton").length;
}

describe("skeleton patterns", () => {
  it.each([
    ["media rows", <MediaRowListSkeleton key="a" label="Loading A…" />],
    [
      "media rows with a handle",
      <MediaRowListSkeleton key="b" label="Loading A…" hasHandle count={2} />,
    ],
    ["people", <PersonRowListSkeleton key="c" label="Loading A…" />],
    ["messages", <MessageListSkeleton key="d" label="Loading A…" />],
    ["gallery", <ImageGridSkeleton key="e" label="Loading A…" />],
    [
      "gallery without captions",
      <ImageGridSkeleton key="f" label="Loading A…" hasCaption={false} />,
    ],
    ["form", <FormSkeleton key="g" label="Loading A…" />],
    ["overview", <OverviewSkeleton key="h" label="Loading A…" />],
    ["run page", <RunDetailSkeleton key="i" label="Loading A…" />],
    ["dashboard", <AdminShellSkeleton key="j" label="Loading A…" />],
  ])("draws placeholders for %s and announces the label once", (_name, pattern) => {
    const { container } = render(pattern);

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByText("Loading A…")).toBeInTheDocument();
    expect(countPlaceholders(container)).toBeGreaterThan(3);
  });

  it("draws as many rows as asked for", () => {
    const { container } = render(<ImageGridSkeleton label="Loading…" count={5} />);

    expect(container.querySelectorAll(".aspect-square")).toHaveLength(5);
  });
});
