"use client";

import { useSiteLinks } from "@/components/site/site-links-provider";
import { Button } from "@/components/ui/button";

/** Where people hear about the next run: the WhatsApp channel (when set) and Instagram. */
export function FollowLinks() {
  const { whatsappChannelUrl, instagramUrl, instagramHandle } = useSiteLinks();

  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      {whatsappChannelUrl ? (
        <Button renderAsChild>
          <a href={whatsappChannelUrl} target="_blank" rel="noopener noreferrer">
            Join the WhatsApp channel
          </a>
        </Button>
      ) : null}
      <Button renderAsChild variant="secondary">
        <a href={instagramUrl} target="_blank" rel="noopener noreferrer">
          Follow @{instagramHandle}
        </a>
      </Button>
    </div>
  );
}
