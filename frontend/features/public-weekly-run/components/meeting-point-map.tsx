import { ExternalLink, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";

import { buildMapEmbedUrl, buildMapOpenUrl } from "../api/google-maps-links";

interface MeetingPointMapProps {
  meetingPointName: string;
  meetingPointUrl: string | null;
}

/** A small map of the titik kumpul, made from its name or map link, with a button to open it. */
export function MeetingPointMap({ meetingPointName, meetingPointUrl }: MeetingPointMapProps) {
  const meetingPoint = { name: meetingPointName, url: meetingPointUrl };

  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-[16/9] w-full overflow-hidden rounded-(--radius-input) border border-border bg-soft-surface sm:aspect-[2/1]">
        <iframe
          title={`Map of ${meetingPointName}`}
          src={buildMapEmbedUrl(meetingPoint)}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="size-full border-0"
        />
      </div>
      <Button renderAsChild className="min-h-12 w-full">
        <a href={buildMapOpenUrl(meetingPoint)} target="_blank" rel="noopener noreferrer">
          <MapPin aria-hidden="true" className="size-5" />
          Open the titik kumpul in Google Maps
          <ExternalLink aria-hidden="true" className="size-4" />
        </a>
      </Button>
    </div>
  );
}
