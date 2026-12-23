import { MEDIA_UPLOAD_RULES, getFileExtensionForContentType } from './media-upload-rules.js';

describe('media upload rules', () => {
  it('follows the file size limits from the PRD', () => {
    const megabyte = 1024 * 1024;

    expect(MEDIA_UPLOAD_RULES['weekly-run-banner'].maxSizeInBytes).toBe(10 * megabyte);
    expect(MEDIA_UPLOAD_RULES['weekly-run-map'].maxSizeInBytes).toBe(10 * megabyte);
    expect(MEDIA_UPLOAD_RULES['hero-slide-image'].maxSizeInBytes).toBe(15 * megabyte);
    expect(MEDIA_UPLOAD_RULES['hero-slide-video'].maxSizeInBytes).toBe(50 * megabyte);
    expect(MEDIA_UPLOAD_RULES['gallery-photo'].maxSizeInBytes).toBe(15 * megabyte);
    expect(MEDIA_UPLOAD_RULES['gallery-video'].maxSizeInBytes).toBe(100 * megabyte);
  });

  it('knows the file extension of every allowed content type', () => {
    for (const rule of Object.values(MEDIA_UPLOAD_RULES)) {
      for (const contentType of rule.allowedContentTypes) {
        expect(getFileExtensionForContentType(contentType)).toMatch(/^[a-z0-9]+$/);
      }
    }
  });

  it('fails loudly for an unknown content type', () => {
    expect(() => getFileExtensionForContentType('application/pdf')).toThrow(/application\/pdf/);
  });
});
