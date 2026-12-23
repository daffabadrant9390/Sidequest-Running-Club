"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { FormSkeleton } from "@/components/ui/skeleton-patterns";
import { ErrorState } from "@/components/ui/state-panels";
import { ApiError } from "@/lib/api/api-error";

import { LEGAL_PAGE_PATHS, type LegalPageKind } from "../api/legal-page-schemas";
import { useLegalPage } from "../hooks/use-legal-page";
import { LegalPageDetailsForm } from "./legal-page-details-form";
import { LegalSectionsPanel } from "./legal-sections-panel";

/** Everything the team can change on one legal page. */
export function LegalPageEditor({ kind }: { kind: LegalPageKind }) {
  const { data, isPending, isError, error, refetch } = useLegalPage(kind);

  if (isPending) {
    return <FormSkeleton label="Loading the page…" fieldCount={4} />;
  }
  if (isError) {
    return (
      <ErrorState
        message={error instanceof ApiError ? error.message : "We could not load this page."}
        onRetry={() => void refetch()}
      />
    );
  }

  const isVisibleToVisitors = data.page.published && data.sections.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={isVisibleToVisitors ? "success" : "warning"}>
          {isVisibleToVisitors ? "Live on the website" : "Shows “ready soon” to visitors"}
        </Badge>
        <Link
          href={LEGAL_PAGE_PATHS[kind]}
          target="_blank"
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
        >
          View on website
          <ExternalLink aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <LegalPageDetailsForm page={data.page} sectionCount={data.sections.length} />
      <LegalSectionsPanel kind={kind} sections={data.sections} />
    </div>
  );
}
