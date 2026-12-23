import type { MediaAssetRow } from '../../database/schema.js';
import { buildPublicMediaUrl, toMediaAssetResponse } from './media-asset-response.js';

const baseRow: MediaAssetRow = {
  id: '0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11',
  purpose: 'gallery-photo',
  status: 'ready',
  originalFileName: 'run.jpg',
  contentType: 'image/jpeg',
  declaredSizeInBytes: 1000,
  originalStorageKey: 'originals/gallery/a.jpg',
  publicStorageKey: 'images/gallery/a.webp',
  widthInPixels: 800,
  heightInPixels: 600,
  uploadedByUserId: null,
  createdAt: new Date('2026-12-17T03:00:00.000Z'),
  readyAt: new Date('2026-12-17T03:00:05.000Z'),
};

describe('buildPublicMediaUrl', () => {
  it('joins the base address and the path with a single slash', () => {
    expect(buildPublicMediaUrl('https://media.example.test/', 'images/a.webp')).toBe(
      'https://media.example.test/images/a.webp',
    );
  });
});

describe('toMediaAssetResponse', () => {
  it('gives the public address of a ready file', () => {
    expect(toMediaAssetResponse(baseRow, 'https://media.example.test')).toEqual({
      id: baseRow.id,
      purpose: 'gallery-photo',
      mediaKind: 'image',
      status: 'ready',
      originalFileName: 'run.jpg',
      publicUrl: 'https://media.example.test/images/gallery/a.webp',
      widthInPixels: 800,
      heightInPixels: 600,
      smallerVersions: [
        {
          widthInPixels: 480,
          url: 'https://media.example.test/images/gallery/a-480w.webp',
        },
      ],
      createdAt: '2026-12-17T03:00:00.000Z',
    });
  });

  it('hides the public address until the upload is finished', () => {
    const pendingResponse = toMediaAssetResponse(
      { ...baseRow, status: 'pending-upload' },
      'https://media.example.test',
    );

    expect(pendingResponse.publicUrl).toBeNull();
  });

  it('gives no address when the row has no public path', () => {
    const responseWithoutPath = toMediaAssetResponse(
      { ...baseRow, publicStorageKey: null },
      'https://media.example.test',
    );

    expect(responseWithoutPath.publicUrl).toBeNull();
  });

  it('lists only the smaller versions that are narrower than the full size photo', () => {
    const wideResponse = toMediaAssetResponse(
      { ...baseRow, widthInPixels: 2400, heightInPixels: 1600 },
      'https://media.example.test',
    );
    const tinyResponse = toMediaAssetResponse(
      { ...baseRow, widthInPixels: 300, heightInPixels: 200 },
      'https://media.example.test',
    );

    expect(wideResponse.smallerVersions.map((version) => version.widthInPixels)).toEqual([
      480, 960, 1600,
    ]);
    expect(tinyResponse.smallerVersions).toEqual([]);
  });

  it('has no smaller versions for a video or a file that is not ready', () => {
    const videoResponse = toMediaAssetResponse(
      { ...baseRow, purpose: 'gallery-video', widthInPixels: null, heightInPixels: null },
      'https://media.example.test',
    );
    const pendingResponse = toMediaAssetResponse(
      { ...baseRow, status: 'pending-upload', widthInPixels: 2400 },
      'https://media.example.test',
    );

    expect(videoResponse.smallerVersions).toEqual([]);
    expect(pendingResponse.smallerVersions).toEqual([]);
  });
});
