import { buildRun } from "@/features/weekly-runs/test-support/build-run";

import { buildRegistration } from "../test-support/build-registration";
import { buildWhatsappReminderLink } from "./build-whatsapp-reminder-link";

function decodedMessage(link: string): string {
  return decodeURIComponent(link.split("?text=")[1] ?? "");
}

describe("buildWhatsappReminderLink", () => {
  it("opens a chat with the runner's number, without the plus sign", () => {
    const link = buildWhatsappReminderLink({
      registration: buildRegistration(),
      run: buildRun(),
    });

    expect(link.startsWith("https://wa.me/628123456789?text=")).toBe(true);
  });

  it("writes a reminder in Indonesian with the run, the time and the place", () => {
    const message = decodedMessage(
      buildWhatsappReminderLink({ registration: buildRegistration(), run: buildRun() }),
    );

    expect(message).toContain("Halo Budi!");
    expect(message).toContain("Sunday Long Run dimulai Minggu, 27 Desember 2026");
    expect(message).toContain("kumpul jam 06:00 WIB di Gelora Bung Karno, Gate 5");
    expect(message).toContain("Peta: https://maps.example.test/gbk");
  });

  it("leaves out the map line when the run has no map link", () => {
    const message = decodedMessage(
      buildWhatsappReminderLink({
        registration: buildRegistration({ fullName: "  Sari " }),
        run: buildRun({ meetingPointUrl: null }),
      }),
    );

    expect(message).toContain("Halo Sari!");
    expect(message).not.toContain("Peta:");
  });
});
