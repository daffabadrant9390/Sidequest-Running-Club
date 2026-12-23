import { buildImageVariantStorageKey, buildStorageKeys } from './build-storage-keys.js';

const mediaAssetId = '0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11';
const uploadedAt = new Date('2026-12-20T10:00:00+07:00');

describe('buildStorageKeys', () => {
  it('puts a run banner in the folder of the run date and publishes a WebP path', () => {
    expect(
      buildStorageKeys({
        mediaAssetId,
        purpose: 'weekly-run-banner',
        contentType: 'image/png',
        runDate: '2026-12-27',
        uploadedAt,
      }),
    ).toEqual({
      originalStorageKey: `runs/2026-12-27/banner/${mediaAssetId}.png`,
      publicStorageKey: `runs/2026-12-27/banner/${mediaAssetId}.webp`,
    });
  });

  it('keeps the maps of a run apart from its banner', () => {
    expect(
      buildStorageKeys({
        mediaAssetId,
        purpose: 'weekly-run-map',
        contentType: 'image/jpeg',
        runDate: '2026-12-27',
        uploadedAt,
      }).publicStorageKey,
    ).toBe(`runs/2026-12-27/maps/${mediaAssetId}.webp`);
  });

  it('keeps the original photo in the same folder of the private bucket', () => {
    expect(
      buildStorageKeys({
        mediaAssetId,
        purpose: 'gallery-photo',
        contentType: 'image/jpeg',
        uploadedAt,
      }),
    ).toEqual({
      originalStorageKey: `gallery/2026-12/${mediaAssetId}.jpg`,
      publicStorageKey: `gallery/2026-12/${mediaAssetId}.webp`,
    });
  });

  it('puts a video straight in the public path and has no original', () => {
    expect(
      buildStorageKeys({
        mediaAssetId,
        purpose: 'hero-slide-video',
        contentType: 'video/quicktime',
        uploadedAt,
      }),
    ).toEqual({
      originalStorageKey: null,
      publicStorageKey: `hero/2026-12/${mediaAssetId}.mov`,
    });
  });

  it('names the month folder after the month in Jakarta, not in UTC', () => {
    // 20:00 UTC on 31 December is already 1 January in Jakarta.
    const newYearInJakarta = new Date('2026-12-31T20:00:00Z');

    expect(
      buildStorageKeys({
        mediaAssetId,
        purpose: 'gallery-video',
        contentType: 'video/mp4',
        uploadedAt: newYearInJakarta,
      }).publicStorageKey,
    ).toBe(`gallery/2027-01/${mediaAssetId}.mp4`);
  });

  it('refuses to build the path of a run image without the run date', () => {
    expect(() =>
      buildStorageKeys({
        mediaAssetId,
        purpose: 'weekly-run-banner',
        contentType: 'image/jpeg',
        uploadedAt,
      }),
    ).toThrow(/date of its run/);
  });
});

describe('buildImageVariantStorageKey', () => {
  it('puts the width before the extension of the full size path', () => {
    expect(buildImageVariantStorageKey('gallery/2026-12/abc.webp', 480)).toBe(
      'gallery/2026-12/abc-480w.webp',
    );
  });
});
