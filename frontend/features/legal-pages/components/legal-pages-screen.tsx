"use client";

import { useState } from "react";

import { Tabs } from "@/components/ui/tabs";

import { LEGAL_PAGE_KINDS, LEGAL_PAGE_LABELS, type LegalPageKind } from "../api/legal-page-schemas";
import { LegalPageEditor } from "./legal-page-editor";

/** The Legal pages menu of the dashboard: one tab for the privacy policy, one for the terms. */
export function LegalPagesScreen() {
  const [activeKind, setActiveKind] = useState<LegalPageKind>("privacy-policy");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl uppercase">Legal pages</h1>
        <p className="text-muted-foreground">
          Write the Privacy Policy and the Terms and Conditions that visitors read on the website.
        </p>
      </div>
      <Tabs
        label="Legal pages"
        value={activeKind}
        onValueChange={(value) => setActiveKind(value as LegalPageKind)}
        tabs={LEGAL_PAGE_KINDS.map((kind) => ({
          value: kind,
          label: LEGAL_PAGE_LABELS[kind],
          content: <LegalPageEditor kind={kind} />,
        }))}
      />
    </div>
  );
}
