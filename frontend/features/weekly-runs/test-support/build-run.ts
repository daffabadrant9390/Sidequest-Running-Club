import type { Run } from "../api/run-schemas";

/** A run as the backend returns it, for tests. Pass only what the test cares about. */
export function buildRun(overrides: Partial<Run> = {}): Run {
  return {
    id: "3c2b1a90-7d4e-4f6a-8b1c-2d3e4f5a6b7c",
    slug: "sunday-long-run-2026-12-27",
    title: "Sunday Long Run",
    kind: "weekly",
    status: "published",
    runDate: "2026-12-27",
    kumpulTime: "06:00",
    startsAt: "2026-12-26T23:00:00.000Z",
    distanceOptions: ["5K", "10K"],
    paceGroups: ["Easy", "Moderate"],
    capacity: 30,
    registeredCount: 12,
    spotsLeft: 18,
    registrationOpen: true,
    registrationState: "open",
    meetingPointName: "Gelora Bung Karno, Gate 5",
    meetingPointUrl: "https://maps.example.test/gbk",
    routeUrl: null,
    description: "Easy pace. Coffee afterwards.",
    banner: {
      mediaAssetId: "a1b2c3d4-0000-4000-8000-000000000001",
      publicUrl: "https://media.example.test/banner.webp",
      widthInPixels: 1600,
      heightInPixels: 900,
    },
    meetingMap: null,
    routeMap: null,
    publishedAt: "2026-12-20T10:00:00.000Z",
    ...overrides,
  };
}
