import type { HeroSlide } from "../api/hero-slide-schemas";

/** A slide as the backend returns it, for tests. */
export function buildHeroSlide(overrides: Partial<HeroSlide> = {}): HeroSlide {
  return {
    id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
    headline: "Run with us",
    subtitle: "Every Sunday morning",
    buttonLabel: "Join the run",
    buttonUrl: "/weekly-run",
    desktopMedia: {
      id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
      mediaKind: "image",
      publicUrl: "https://media.example.test/hero/a.webp",
    },
    mobileMedia: null,
    altText: "Runners at sunrise",
    focusX: 50,
    focusY: 50,
    sortOrder: 0,
    active: true,
    ...overrides,
  };
}
