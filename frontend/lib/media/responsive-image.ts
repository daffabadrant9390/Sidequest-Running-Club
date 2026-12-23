import { z } from "zod";

/** The smaller copies of a photo the backend made, and the width of the full size file. */
export const responsiveImageFieldsSchema = {
  widthInPixels: z.number().nullable().optional(),
  smallerVersions: z.array(z.object({ widthInPixels: z.number(), url: z.string() })).optional(),
};

export interface ResponsiveImageSource {
  fullUrl: string;
  fullWidthInPixels: number | null;
  smallerVersions: { widthInPixels: number; url: string }[];
}

/** Builds the source of an image from a media object as the API returns it. */
export function buildResponsiveImageSource(media: {
  publicUrl: string | null;
  widthInPixels?: number | null | undefined;
  smallerVersions?: { widthInPixels: number; url: string }[] | undefined;
}): ResponsiveImageSource | null {
  if (!media.publicUrl) {
    return null;
  }
  return {
    fullUrl: media.publicUrl,
    fullWidthInPixels: media.widthInPixels ?? null,
    smallerVersions: media.smallerVersions ?? [],
  };
}

/**
 * A loader for next/image. For a wanted width it returns the smallest copy that is at least that
 * wide, or the full size file when no copy is wide enough.
 */
export function createResponsiveImageLoader(source: ResponsiveImageSource) {
  const copiesFromSmallToLarge = [...source.smallerVersions].sort(
    (first, second) => first.widthInPixels - second.widthInPixels,
  );
  return ({ width }: { src: string; width: number }): string =>
    copiesFromSmallToLarge.find((copy) => copy.widthInPixels >= width)?.url ?? source.fullUrl;
}
