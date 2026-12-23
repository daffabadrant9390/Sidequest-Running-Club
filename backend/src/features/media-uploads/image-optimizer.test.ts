import sharp from 'sharp';

import { createTestJpegBuffer } from '../../test-support/create-test-image-buffer.js';
import { MAX_IMAGE_SIDE_IN_PIXELS, optimizeImageWithSharp } from './image-optimizer.js';

describe('optimizeImageWithSharp', () => {
  it('shrinks a large photo to 2400 px on the longest side and saves it as WebP', async () => {
    const largePhoto = await createTestJpegBuffer({ widthInPixels: 3200, heightInPixels: 1600 });

    const optimizedImage = await optimizeImageWithSharp(largePhoto);
    const optimizedMetadata = await sharp(optimizedImage.imageBuffer).metadata();

    expect(optimizedImage.contentType).toBe('image/webp');
    expect(optimizedImage.widthInPixels).toBe(MAX_IMAGE_SIDE_IN_PIXELS);
    expect(optimizedImage.heightInPixels).toBe(1200);
    expect(optimizedMetadata.format).toBe('webp');
  });

  it('also makes smaller copies that are narrower than the full size image', async () => {
    const largePhoto = await createTestJpegBuffer({ widthInPixels: 2000, heightInPixels: 1000 });

    const optimizedImage = await optimizeImageWithSharp(largePhoto);

    expect(optimizedImage.smallerVariants.map((variant) => variant.widthInPixels)).toEqual([
      480, 960, 1600,
    ]);
    const smallestMetadata = await sharp(optimizedImage.smallerVariants[0]?.imageBuffer).metadata();
    expect(smallestMetadata.width).toBe(480);
    expect(smallestMetadata.format).toBe('webp');
  });

  it('makes no smaller copies of a photo that is already small', async () => {
    const smallPhoto = await createTestJpegBuffer({ widthInPixels: 400, heightInPixels: 300 });

    const optimizedImage = await optimizeImageWithSharp(smallPhoto);

    expect(optimizedImage.smallerVariants).toEqual([]);
  });

  it('does not enlarge a small photo', async () => {
    const smallPhoto = await createTestJpegBuffer({ widthInPixels: 300, heightInPixels: 200 });

    const optimizedImage = await optimizeImageWithSharp(smallPhoto);

    expect(optimizedImage.widthInPixels).toBe(300);
    expect(optimizedImage.heightInPixels).toBe(200);
  });

  it('turns a sideways phone photo upright and drops its metadata', async () => {
    const sidewaysPhoto = await createTestJpegBuffer({
      widthInPixels: 400,
      heightInPixels: 200,
      exifOrientation: 6,
    });

    const optimizedImage = await optimizeImageWithSharp(sidewaysPhoto);
    const optimizedMetadata = await sharp(optimizedImage.imageBuffer).metadata();

    expect(optimizedImage.widthInPixels).toBe(200);
    expect(optimizedImage.heightInPixels).toBe(400);
    expect(optimizedMetadata.exif).toBeUndefined();
  });

  it('rejects a file that is not an image', async () => {
    await expect(optimizeImageWithSharp(Buffer.from('this is not an image'))).rejects.toThrow();
  });
});
