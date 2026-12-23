import sharp from 'sharp';

/** Makes a real JPEG of a flat color. `orientation` mimics a phone photo held sideways. */
export async function createTestJpegBuffer(input: {
  widthInPixels: number;
  heightInPixels: number;
  exifOrientation?: number;
}): Promise<Buffer> {
  const imageBuilder = sharp({
    create: {
      width: input.widthInPixels,
      height: input.heightInPixels,
      channels: 3,
      background: '#336699',
    },
  });
  const imageWithMetadata = input.exifOrientation
    ? imageBuilder.withMetadata({ orientation: input.exifOrientation })
    : imageBuilder;
  return imageWithMetadata.jpeg().toBuffer();
}
