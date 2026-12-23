"use client";

import { useState } from "react";

import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import { Tabs } from "@/components/ui/tabs";
import type { Run } from "@/features/weekly-runs/api/run-schemas";

type RunMap = NonNullable<Run["meetingMap"]>;

function MapImage({ map, alt }: { map: RunMap; alt: string }) {
  return (
    <ImageWithPlaceholder
      src={map.publicUrl}
      alt={alt}
      width={map.widthInPixels ?? 1200}
      height={map.heightInPixels ?? 800}
      iconClassName="size-12"
      showMessage
      className="aspect-[3/2] w-full rounded-(--radius-input) object-contain"
    />
  );
}

/** The two maps of a run, the titik kumpul and the route, behind two tabs. Skipped when there are none. */
export function RunMapsPanel({ run }: { run: Run }) {
  const maps = [
    {
      value: "meeting-point",
      label: "Titik kumpul",
      alt: "Map of the meeting point",
      map: run.meetingMap,
    },
    { value: "route", label: "Route map", alt: "Map of the route", map: run.routeMap },
  ].flatMap((entry) => (entry.map ? [{ ...entry, map: entry.map }] : []));
  const [chosenMap, setChosenMap] = useState<string>(maps[0]?.value ?? "");

  if (maps.length === 0) {
    return null;
  }

  return (
    <div className="rounded-(--radius-card) border border-border bg-card p-4 sm:p-5">
      {maps.length === 1 && maps[0] ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">{maps[0].label}</h2>
          <MapImage map={maps[0].map} alt={maps[0].alt} />
        </div>
      ) : (
        <Tabs
          label="Maps of this run"
          value={chosenMap}
          onValueChange={setChosenMap}
          tabs={maps.map(({ value, label, alt, map }) => ({
            value,
            label,
            content: <MapImage map={map} alt={alt} />,
          }))}
        />
      )}
    </div>
  );
}
