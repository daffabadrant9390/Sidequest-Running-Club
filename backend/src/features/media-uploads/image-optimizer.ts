import sharp from 'sharp';

import { RESPONSIVE_IMAGE_WIDTHS_IN_PIXELS } from './build-storage-keys.js';

export const MAX_IMAGE_SIDE_IN_PIXELS = 2400;
const WEBP_QUALITY = 90;

const RESPONSIVE_WIDTHS = RESPONSIVE_IMAGE_WIDTHS_IN_PIXELS;
const MAX_INPUT_PIXELS = 100_000_000;

export interface ImageVariant {
  widthInPixels: number;
  imageBuffer: Buffer;
}

export interface OptimizedImage {
  imageBuffer: Buffer;
  /** Smaller copies, only for the widths that are smaller than the full size image. */
  smallerVariants: ImageVariant[];
  contentType: 'image/webp';
  widthInPixels: number;
  heightInPixels: number;
}

export type ImageOptimizer = (originalImageBuffer: Buffer) => Promise<OptimizedImage>;

/**
 * Turns an uploaded photo into the version visitors see:
 * rotated the right way up, at most 2400 px on the longest side, saved as WebP, plus smaller
 * copies (480, 960 and 1600 px wide) for phones and small screens.
 * Sharp drops all metadata by default, so camera details and GPS location are removed.
 */
export const optimizeImageWithSharp: ImageOptimizer = async (originalImageBuffer) => {
  const { data: imageBuffer, info: imageInfo } = await sharp(originalImageBuffer, {
    limitInputPixels: MAX_INPUT_PIXELS,
  })
    .rotate()
    .resize({
      width: MAX_IMAGE_SIDE_IN_PIXELS,
      height: MAX_IMAGE_SIDE_IN_PIXELS,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer({ resolveWithObject: true });

  const smallerVariants = await Promise.all(
    RESPONSIVE_WIDTHS.filter((variantWidth) => variantWidth < imageInfo.width).map(
      async (variantWidth) => ({
        widthInPixels: variantWidth,
        imageBuffer: await sharp(originalImageBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
          .rotate()
          .resize({ width: variantWidth, withoutEnlargement: true })
          .webp({ quality: WEBP_QUALITY })
          .toBuffer(),
      }),
    ),
  );

  return {
    imageBuffer,
    smallerVariants,
    contentType: 'image/webp',
    widthInPixels: imageInfo.width,
    heightInPixels: imageInfo.height,
  };
};
