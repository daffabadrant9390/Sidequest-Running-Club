"use client";

import { useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import { Tabs } from "@/components/ui/tabs";

import { DistanceOptionsPanel } from "./distance-options-panel";
import { PaceOptionsPanel } from "./pace-options-panel";

/** Where the admin keeps the distances and pace groups that every run can pick from. */
export function RunOptionsDialog({ onClose }: { onClose: () => void }) {
  const [chosenTab, setChosenTab] = useState("distances");

  return (
    <Dialog
      title="Distances and pace groups"
      description="These are the choices you can tick on a run. Changing them here does not change runs that already exist."
      onClose={onClose}
    >
      <Tabs
        label="Kinds of options"
        value={chosenTab}
        onValueChange={setChosenTab}
        tabs={[
          { value: "distances", label: "Distances", content: <DistanceOptionsPanel /> },
          { value: "pace-groups", label: "Pace groups", content: <PaceOptionsPanel /> },
        ]}
      />
    </Dialog>
  );
}
