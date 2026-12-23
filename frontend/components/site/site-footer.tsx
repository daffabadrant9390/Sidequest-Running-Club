import Link from "next/link";
import type { ReactNode } from "react";

import type { SiteLinks } from "@/lib/site-links";

const footerLinkStyles =
  "inline-flex min-h-11 cursor-pointer items-center text-[15px] underline-offset-4 hover:underline";

const FOOTER_TAGLINE =
  "No pace. No pressure. Just run. Run free. Run together. Everyone's welcome.";

function ExternalFooterLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={footerLinkStyles}>
      {children}
    </a>
  );
}

function FooterColumn({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label} className="flex min-w-0 flex-col">
      <p className="mb-1 text-[13px] font-semibold tracking-[0.14em] uppercase opacity-60">
        {label}
      </p>
      {children}
    </nav>
  );
}

/** The bottom of every public page: the pages, where to find the club, and a line from the settings. */
export function SiteFooter({ links }: { links: SiteLinks }) {
  return (
    <footer className="bg-foreground text-background">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-10 px-4 py-10 sm:px-5 sm:py-14 md:px-10">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between">
          <div className="flex max-w-sm flex-col gap-3">
            <p className="font-heading text-2xl sm:text-3xl uppercase">Sidequest©</p>
            <p className="opacity-80">{links.footerLine ?? FOOTER_TAGLINE}</p>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4 sm:gap-x-10 lg:gap-x-14">
            <FooterColumn label="Explore">
              <Link href="/" className={footerLinkStyles}>
                Home
              </Link>
              <Link href="/weekly-run" className={footerLinkStyles}>
                Weekly Run
              </Link>
              <Link href="/gallery" className={footerLinkStyles}>
                Gallery
              </Link>
              <Link href="/contact" className={footerLinkStyles}>
                Contact
              </Link>
            </FooterColumn>
            <FooterColumn label="Club">
              <Link href="/membership" className={footerLinkStyles}>
                Membership
              </Link>
              <Link href="/partners" className={footerLinkStyles}>
                Partners
              </Link>
              <Link href="/admin/log-in" className={footerLinkStyles}>
                Admin login
              </Link>
            </FooterColumn>
            <FooterColumn label="Legal">
              <Link href="/privacy-policy" className={footerLinkStyles}>
                Privacy Policy
              </Link>
              <Link href="/terms-and-conditions" className={footerLinkStyles}>
                Terms and Conditions
              </Link>
            </FooterColumn>
            <FooterColumn label="Find us">
              <ExternalFooterLink href={links.instagramUrl}>
                {`Instagram @${links.instagramHandle}`}
              </ExternalFooterLink>
              {links.threadsUrl ? (
                <ExternalFooterLink href={links.threadsUrl}>Threads</ExternalFooterLink>
              ) : null}
              {links.stravaClubUrl ? (
                <ExternalFooterLink href={links.stravaClubUrl}>Strava club</ExternalFooterLink>
              ) : null}
              {links.whatsappChannelUrl ? (
                <ExternalFooterLink href={links.whatsappChannelUrl}>
                  WhatsApp channel
                </ExternalFooterLink>
              ) : null}
              {links.contactEmail ? (
                <a href={`mailto:${links.contactEmail}`} className={footerLinkStyles}>
                  {links.contactEmail}
                </a>
              ) : null}
            </FooterColumn>
          </div>
        </div>
        <p className="border-t border-background/30 pt-5 text-sm opacity-70">
          © Sidequest Runners · Jakarta
        </p>
      </div>
    </footer>
  );
}
