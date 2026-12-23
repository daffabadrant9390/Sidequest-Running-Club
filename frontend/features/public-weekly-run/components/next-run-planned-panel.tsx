import { FollowLinks } from "./follow-links";

/** Shown when no run is published: a route being drawn next to a clock, and where to follow. */
export function NextRunPlannedPanel() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-(--radius-card) border border-border bg-card px-4 py-10 text-center sm:px-6 sm:py-14">
      <svg
        viewBox="0 0 320 180"
        width="240"
        role="img"
        aria-label="A route being drawn, with a clock"
        className="mb-3 h-auto max-w-full"
      >
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M28 140C70 140 70 96 112 96S150 140 192 120 214 64 258 52"
            stroke="var(--border)"
            strokeWidth="5"
            strokeDasharray="2 12"
          />
          <path
            className="route-drawn"
            d="M28 140C70 140 70 96 112 96S150 140 192 120"
            stroke="var(--accent)"
            strokeWidth="5"
          />
        </g>
        <circle cx="28" cy="140" r="9" fill="var(--accent)" />
        <circle cx="28" cy="140" r="3.5" fill="var(--card)" />
        <path
          d="M258 24c-12 0-20 9-20 20 0 15 20 32 20 32s20-17 20-32c0-11-8-20-20-20z"
          fill="none"
          stroke="var(--muted-foreground)"
          strokeWidth="3"
          strokeDasharray="4 5"
        />
        <circle
          cx="258"
          cy="44"
          r="6"
          fill="none"
          stroke="var(--muted-foreground)"
          strokeWidth="3"
          strokeDasharray="3 4"
        />
        <g transform="translate(230 118)">
          <circle
            cx="24"
            cy="24"
            r="22"
            fill="var(--soft-surface)"
            stroke="var(--foreground)"
            strokeWidth="3"
          />
          <path
            className="clock-hand"
            d="M24 24V10M24 24l10 6"
            stroke="var(--foreground)"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>
      <h2 className="font-heading text-title uppercase">Next run is being planned</h2>
      <p className="mb-3 max-w-md text-muted-foreground">
        We are putting the next Sunday run together. Please wait a little. It will show up here as
        soon as it is announced.
      </p>
      <FollowLinks />
    </div>
  );
}
