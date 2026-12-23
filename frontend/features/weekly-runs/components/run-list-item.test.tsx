import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";

import { buildRun } from "../test-support/build-run";
import { RunListItem } from "./run-list-item";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("../api/weekly-runs-api");

function renderItem(run = buildRun()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ul>
        <RunListItem run={run} />
      </ul>
    </QueryClientProvider>,
  );
}

describe("RunListItem", () => {
  it("shows the run, its schedule and how many people joined", () => {
    renderItem();

    expect(screen.getByRole("heading", { name: "Sunday Long Run" })).toBeInTheDocument();
    expect(screen.getByText(/gather 06:00 · Gelora Bung Karno, Gate 5/)).toBeInTheDocument();
    expect(screen.getByText("12 of 30 registered")).toBeInTheDocument();
    expect(document.querySelector("img")).toHaveAttribute(
      "src",
      "https://media.example.test/banner.webp",
    );
  });

  it("shows only the count when there is no capacity, and no image without a banner", () => {
    renderItem(buildRun({ capacity: null, banner: null }));

    expect(screen.getByText("12 registered")).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
  });

  it("links to the details of the run", () => {
    const run = buildRun();
    renderItem(run);

    expect(screen.getByRole("link", { name: "See details of Sunday Long Run" })).toHaveAttribute(
      "href",
      `/admin/runs/${run.id}`,
    );
  });

  it("offers only the two most common actions, and leaves the rest to the detail page", () => {
    renderItem();

    expect(screen.getByRole("button", { name: "Archive Sunday Long Run" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Publish|Unpublish|Duplicate/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Edit|Registrations/ })).not.toBeInTheDocument();
  });

  it("has no archive button for an archived run", () => {
    renderItem(buildRun({ status: "archived" }));

    expect(screen.queryByRole("button", { name: /Archive/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /See details of/ })).toBeInTheDocument();
  });
});
