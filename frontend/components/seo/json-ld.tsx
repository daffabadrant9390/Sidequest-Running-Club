interface JsonLdProps {
  /** Structured data, such as the objects made in lib/seo/structured-data. */
  data: Record<string, unknown>;
}

/**
 * Puts structured data in the page for search engines. A "<" is escaped so that text from the
 * dashboard can never close the script tag.
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
