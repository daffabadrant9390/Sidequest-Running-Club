import { JsonLd } from "@/components/seo/json-ld";
import { Reveal } from "@/components/ui/reveal";
import { getPublicSettings } from "@/features/public-site/api/public-site-api";
import { ContactDetails } from "@/features/public-site/components/contact-details";
import { ContactForm } from "@/features/public-site/components/contact-form";
import { PageHeading } from "@/features/public-site/components/page-heading";
import { buildPageMetadata } from "@/lib/seo/build-page-metadata";
import { buildBreadcrumbStructuredData } from "@/lib/seo/structured-data";
import { buildSiteLinks } from "@/lib/site-links";
import { buildAbsoluteUrl } from "@/lib/site-url";

export const metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Get in touch with Sidequest Running Club in Jakarta: join the club, collaborate, or ask about our runs and events.",
  path: "/contact",
});

export default async function ContactPage() {
  const links = buildSiteLinks(await getPublicSettings());

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact Sidequest Running Club",
          url: buildAbsoluteUrl("/contact"),
        }}
      />
      <JsonLd
        data={buildBreadcrumbStructuredData([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      <PageHeading
        label="Contact"
        title="Say hi"
        summary="Want to join, collaborate or help at an event? Send us a message."
      />
      <div className="mx-auto grid w-full max-w-[1240px] items-start gap-10 px-4 sm:px-5 pb-14 sm:pb-24 md:px-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <Reveal>
          <ContactDetails links={links} />
        </Reveal>
        <Reveal delayMs={120}>
          <div className="rounded-(--radius-card) border border-border bg-card p-5 sm:p-6 md:p-8">
            <ContactForm />
          </div>
        </Reveal>
      </div>
    </>
  );
}
