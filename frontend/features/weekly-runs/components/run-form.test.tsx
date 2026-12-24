import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { uploadImage } from "@/features/media-uploads/api/media-upload-api";
import { ApiError } from "@/lib/api/api-error";

import { listDistanceOptions, listPaceOptions } from "@/features/run-options/api/run-option-api";

import { createRun, updateRun } from "../api/weekly-runs-api";
import { buildRun } from "../test-support/build-run";
import { RunForm } from "./run-form";
import {
  chooseDayOfNextMonth,
  chooseListOption,
} from "@/components/ui/test-support/choose-form-options";

const replaceMock = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: replaceMock }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/weekly-runs-api");
jest.mock("@/features/run-options/api/run-option-api");
jest.mock("@/features/media-uploads/api/media-upload-api");

const createRunMock = jest.mocked(createRun);
const updateRunMock = jest.mocked(updateRun);
const uploadImageMock = jest.mocked(uploadImage);

const OPTION_ID = "00000000-0000-4000-8000-000000000001";

function renderForm(props: Parameters<typeof RunForm>[0]) {
  const queryClient = new QueryClient();
  const invalidateQueries = jest.spyOn(queryClient, "invalidateQueries");
  render(
    <QueryClientProvider client={queryClient}>
      <RunForm {...props} />
    </QueryClientProvider>,
  );
  return { invalidateQueries };
}

/** Fills the required fields and returns the date that was chosen. */
async function fillRequiredFields(): Promise<string> {
  await userEvent.type(screen.getByLabelText("Title"), "Sunday Long Run");
  const runDate = await chooseDayOfNextMonth(screen.getByLabelText("Date"), 15);
  await chooseListOption(screen.getByLabelText("Gathering time"), "06:00");
  await userEvent.type(screen.getByLabelText("Meeting point"), "GBK Gate 5");
  return runDate;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(listDistanceOptions).mockResolvedValue([
    { id: OPTION_ID, amount: 5, unit: "k", label: "5K" },
    { id: OPTION_ID.replace(/1$/, "2"), amount: 10, unit: "k", label: "10K" },
  ]);
  jest
    .mocked(listPaceOptions)
    .mockResolvedValue([{ id: OPTION_ID.replace(/1$/, "3"), name: "Easy" }]);
});

describe("RunForm when creating a run", () => {
  it("shows what is missing and sends nothing", async () => {
    renderForm({ mode: "create" });

    await userEvent.click(screen.getByRole("button", { name: "Create run" }));

    expect(await screen.findByText("Enter a title for the run.")).toBeInTheDocument();
    expect(screen.getByText("Choose the date of the run.")).toBeInTheDocument();
    expect(screen.getByText(/Choose the time everyone gathers/)).toBeInTheDocument();
    expect(screen.getByText("Enter where everyone meets.")).toBeInTheDocument();
    expect(createRunMock).not.toHaveBeenCalled();
  });

  it("explains each optional field that does not fit its meaning", async () => {
    renderForm({ mode: "create" });

    await fillRequiredFields();
    await userEvent.type(screen.getByLabelText("Meeting point map link (optional)"), "not a link");
    await userEvent.type(
      screen.getByLabelText("Route link (optional)"),
      "ftp://files.example.test",
    );
    await userEvent.type(screen.getByLabelText("Capacity (optional)"), "0");
    await userEvent.click(screen.getByRole("button", { name: "Create run" }));

    expect(await screen.findByText(/whole number from 1 to 5000/)).toBeInTheDocument();
    expect(screen.getAllByText("Enter a web address that starts with https://.")).toHaveLength(2);
    expect(createRunMock).not.toHaveBeenCalled();
  });

  it("creates the run, refreshes the lists, shows a toast and opens the new run", async () => {
    createRunMock.mockResolvedValue(buildRun({ id: "new-run-id", title: "Sunday Long Run" }));
    const { invalidateQueries } = renderForm({ mode: "create" });

    const chosenRunDate = await fillRequiredFields();
    await userEvent.click(await screen.findByRole("button", { name: "5K" }));
    await userEvent.click(screen.getByRole("button", { name: "10K" }));
    await userEvent.click(screen.getByRole("button", { name: "Easy" }));
    await userEvent.type(screen.getByLabelText("Capacity (optional)"), "30");
    await userEvent.click(screen.getByLabelText("Registration is open"));
    await userEvent.click(screen.getByRole("button", { name: "Create run" }));

    await waitFor(() => expect(createRunMock).toHaveBeenCalledTimes(1));
    expect(createRunMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Sunday Long Run",
        runDate: chosenRunDate,
        kumpulTime: "06:00",
        meetingPointName: "GBK Gate 5",
        distanceOptions: ["5K", "10K"],
        paceGroups: ["Easy"],
        capacity: 30,
        registrationOpen: false,
        bannerMediaId: null,
      }),
    );
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["runs"] });
    expect(toast.success).toHaveBeenCalledWith('"Sunday Long Run" was created as a draft.');
    expect(replaceMock).toHaveBeenCalledWith("/admin/runs/new-run-id");
  });

  it("shows the server message when it fails and stays on the form", async () => {
    createRunMock.mockRejectedValue(new ApiError(409, "SLUG_UNAVAILABLE", "No free address."));
    renderForm({ mode: "create" });

    await fillRequiredFields();
    await userEvent.click(screen.getByRole("button", { name: "Create run" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("No free address."));
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("shows a general message for an unknown failure", async () => {
    createRunMock.mockRejectedValue(new Error("offline"));
    renderForm({ mode: "create" });

    await fillRequiredFields();
    await userEvent.click(screen.getByRole("button", { name: "Create run" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("waits for a running upload before it can be saved, and sends the banner afterwards", async () => {
    let finishUpload: (value: { mediaAssetId: string; publicUrl: string }) => void = () =>
      undefined;
    uploadImageMock.mockReturnValue(new Promise((resolve) => (finishUpload = resolve)));
    createRunMock.mockResolvedValue(buildRun());
    renderForm({ mode: "create" });
    const chosenRunDate = await fillRequiredFields();

    await userEvent.upload(
      screen.getByLabelText("Banner file"),
      new File(["image"], "banner.png", { type: "image/png" }),
    );

    expect(uploadImageMock).toHaveBeenCalledWith(
      expect.objectContaining({ purpose: "weekly-run-banner", runDate: chosenRunDate }),
    );
    expect(screen.getByRole("button", { name: "Waiting for the upload…" })).toBeDisabled();
    finishUpload({ mediaAssetId: "banner-id", publicUrl: "https://media.example.test/b.webp" });
    await userEvent.click(await screen.findByRole("button", { name: "Create run" }));

    await waitFor(() =>
      expect(createRunMock).toHaveBeenCalledWith(
        expect.objectContaining({ bannerMediaId: "banner-id" }),
      ),
    );
  });

  it("keeps the image uploads locked until the date of the run is chosen", async () => {
    renderForm({ mode: "create" });

    expect(screen.getByLabelText("Banner file")).toBeDisabled();
    expect(screen.getByLabelText("Meeting point map (optional) file")).toBeDisabled();

    await chooseDayOfNextMonth(screen.getByLabelText("Date"), 15);

    expect(screen.getByLabelText("Banner file")).toBeEnabled();
    expect(screen.getByLabelText("Route map (optional) file")).toBeEnabled();
  });

  it("has an upload field for the banner and the two maps", () => {
    renderForm({ mode: "create" });

    expect(screen.getByLabelText("Banner file")).toBeInTheDocument();
    expect(screen.getByLabelText("Meeting point map (optional) file")).toBeInTheDocument();
    expect(screen.getByLabelText("Route map (optional) file")).toBeInTheDocument();
  });
});

describe("RunForm when editing a run", () => {
  it("starts with the details of the run", async () => {
    renderForm({ mode: "edit", run: buildRun() });

    expect(screen.getByLabelText("Title")).toHaveValue("Sunday Long Run");
    expect(screen.getByLabelText("Date")).toHaveTextContent("Sun, 27 Dec 2026");
    expect(screen.getByLabelText("Gathering time")).toHaveTextContent("06:00");
    expect(await screen.findByRole("button", { name: "5K" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "10K" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Capacity (optional)")).toHaveValue("30");
    expect(screen.getByLabelText("Registration is open")).toBeChecked();
    expect(screen.getByAltText("Preview of Banner")).toBeInTheDocument();
  });

  it("keeps a choice of the run that is no longer in the list of options", async () => {
    renderForm({ mode: "edit", run: buildRun({ distanceOptions: ["7K"], paceGroups: [] }) });

    expect(await screen.findByRole("button", { name: "7K" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(await screen.findByRole("button", { name: "5K" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("opens the place where distances and pace groups are managed", async () => {
    renderForm({ mode: "edit", run: buildRun() });

    await userEvent.click(screen.getByRole("button", { name: "Manage distances and pace groups" }));

    expect(
      await screen.findByRole("dialog", { name: "Distances and pace groups" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("saves the changes, even for a run in the past", async () => {
    updateRunMock.mockResolvedValue(buildRun());
    const run = buildRun({ runDate: "2020-01-05" });
    const { invalidateQueries } = renderForm({ mode: "edit", run });

    await userEvent.clear(screen.getByLabelText("Title"));
    await userEvent.type(screen.getByLabelText("Title"), "Sunday Easy Run");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(updateRunMock).toHaveBeenCalledWith(
        run.id,
        expect.objectContaining({ title: "Sunday Easy Run", runDate: "2020-01-05" }),
      ),
    );
    expect(toast.success).toHaveBeenCalledWith("Saved the changes.");
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["runs"] });
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("removes the banner when the admin removes it", async () => {
    updateRunMock.mockResolvedValue(buildRun());
    renderForm({ mode: "edit", run: buildRun() });

    await userEvent.click(screen.getByRole("button", { name: "Remove Banner" }));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(updateRunMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ bannerMediaId: null }),
      ),
    );
  });
});
