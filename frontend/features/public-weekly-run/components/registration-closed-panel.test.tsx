import { render, screen } from "@testing-library/react";

import { SiteLinksProvider } from "@/components/site/site-links-provider";
import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { buildRun } from "@/features/weekly-runs/test-support/build-run";
import { FALLBACK_SITE_LINKS } from "@/lib/site-links";

import { RegistrationClosedPanel } from "./registration-closed-panel";

function renderWithChannel(whatsappChannelUrl: string | null, run: Run) {
  return render(
    <SiteLinksProvider links={{ ...FALLBACK_SITE_LINKS, whatsappChannelUrl }}>
      <RegistrationClosedPanel run={run} />
    </SiteLinksProvider>,
  );
}

describe("RegistrationClosedPanel", () => {
  it("offers the WhatsApp channel when its address is set", () => {
    renderWithChannel(
      "https://whatsapp.example.test/channel",
      buildRun({ registrationState: "full" }),
    );

    expect(screen.getByRole("link", { name: "Join the WhatsApp channel" })).toHaveAttribute(
      "href",
      "https://whatsapp.example.test/channel",
    );
  });

  it("leaves the WhatsApp button out when no address is set", () => {
    renderWithChannel(null, buildRun({ registrationState: "full" }));

    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
  });

  it("falls back to the closed message if an open run reaches it", () => {
    render(<RegistrationClosedPanel run={buildRun({ registrationState: "open" })} />);

    expect(screen.getByText("Closed")).toBeInTheDocument();
  });

  it("uses the registered count when a full run has no capacity", () => {
    render(
      <RegistrationClosedPanel
        run={buildRun({ registrationState: "full", capacity: null, registeredCount: 25 })}
      />,
    );

    expect(screen.getByText("Full · 25 / 25")).toBeInTheDocument();
  });
});
