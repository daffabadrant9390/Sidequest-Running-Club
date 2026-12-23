import type { SiteLinks } from "@/lib/site-links";

const linkStyles = "cursor-pointer font-semibold text-accent underline underline-offset-4";

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="text-base sm:text-lg break-words">{children}</dd>
    </div>
  );
}

/** The other ways to reach the club, from the settings. Only what is set is shown. */
export function ContactDetails({ links }: { links: SiteLinks }) {
  return (
    <dl className="flex flex-col gap-5">
      {links.whatsappChatUrl ? (
        <Detail label="WhatsApp">
          <a
            href={links.whatsappChatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkStyles}
          >
            Chat with us
          </a>
        </Detail>
      ) : null}
      {links.contactEmail ? (
        <Detail label="Email">
          <a href={`mailto:${links.contactEmail}`} className={linkStyles}>
            {links.contactEmail}
          </a>
        </Detail>
      ) : null}
      <Detail label="Instagram">
        <a
          href={links.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={linkStyles}
        >
          @{links.instagramHandle}
        </a>
      </Detail>
      {links.threadsUrl ? (
        <Detail label="Threads">
          <a
            href={links.threadsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkStyles}
          >
            Threads
          </a>
        </Detail>
      ) : null}
      {links.stravaClubUrl ? (
        <Detail label="Strava">
          <a
            href={links.stravaClubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkStyles}
          >
            Our Strava club
          </a>
        </Detail>
      ) : null}
    </dl>
  );
}
