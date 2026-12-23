import type { S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { createR2ObjectStorage } from './object-storage.js';

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(),
}));

const environment = {
  R2_ACCOUNT_ID: 'account-id',
  R2_ACCESS_KEY_ID: 'access-key-id',
  R2_SECRET_ACCESS_KEY: 'secret-access-key',
  R2_BUCKET_PUBLIC: 'public-bucket',
  R2_BUCKET_ORIGINALS: 'originals-bucket',
};

function createStorageWithFakeClient() {
  const sendToR2 = jest.fn();
  const objectStorage = createR2ObjectStorage(environment, {
    send: sendToR2,
  } as unknown as S3Client);
  return { objectStorage, sendToR2 };
}

function readSentCommandInput(sendToR2: jest.Mock, callIndex = 0): Record<string, unknown> {
  const sentCommand = sendToR2.mock.calls[callIndex]?.[0] as { input: Record<string, unknown> };
  return sentCommand.input;
}

describe('createR2ObjectStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a presigned upload address for the right bucket and content type', async () => {
    jest.mocked(getSignedUrl).mockResolvedValue('https://signed.example.test/upload');
    const { objectStorage } = createStorageWithFakeClient();

    const uploadUrl = await objectStorage.createUploadUrl({
      bucketKind: 'originals',
      storageKey: 'originals/gallery/a.jpg',
      contentType: 'image/jpeg',
      expiresInSeconds: 300,
    });

    expect(uploadUrl).toBe('https://signed.example.test/upload');
    const [, signedCommand, signingOptions] = jest.mocked(getSignedUrl).mock
      .calls[0] as unknown as [unknown, { input: Record<string, unknown> }, { expiresIn: number }];
    expect(signedCommand.input).toEqual({
      Bucket: 'originals-bucket',
      Key: 'originals/gallery/a.jpg',
      ContentType: 'image/jpeg',
    });
    expect(signingOptions).toEqual({ expiresIn: 300 });
  });

  it('reads the size and content type of a stored file', async () => {
    const { objectStorage, sendToR2 } = createStorageWithFakeClient();
    sendToR2.mockResolvedValue({ ContentLength: 1234, ContentType: 'image/png' });

    const objectDetails = await objectStorage.getObjectDetails({
      bucketKind: 'public',
      storageKey: 'images/a.webp',
    });

    expect(objectDetails).toEqual({ sizeInBytes: 1234, contentType: 'image/png' });
    expect(readSentCommandInput(sendToR2)).toEqual({
      Bucket: 'public-bucket',
      Key: 'images/a.webp',
    });
  });

  it('treats a missing content length as an empty file', async () => {
    const { objectStorage, sendToR2 } = createStorageWithFakeClient();
    sendToR2.mockResolvedValue({});

    const objectDetails = await objectStorage.getObjectDetails({
      bucketKind: 'public',
      storageKey: 'images/a.webp',
    });

    expect(objectDetails).toEqual({ sizeInBytes: 0, contentType: undefined });
  });

  it.each([
    ['a NotFound error', { name: 'NotFound' }],
    ['a NoSuchKey error', { name: 'NoSuchKey' }],
    ['a 404 response', { name: 'Other', $metadata: { httpStatusCode: 404 } }],
  ])('returns null when the file is missing (%s)', async (_description, error) => {
    const { objectStorage, sendToR2 } = createStorageWithFakeClient();
    sendToR2.mockRejectedValue(error);

    await expect(
      objectStorage.getObjectDetails({ bucketKind: 'public', storageKey: 'missing.webp' }),
    ).resolves.toBeNull();
  });

  it('passes on other errors', async () => {
    const { objectStorage, sendToR2 } = createStorageWithFakeClient();
    sendToR2.mockRejectedValueOnce(new Error('network down'));

    await expect(
      objectStorage.getObjectDetails({ bucketKind: 'public', storageKey: 'a.webp' }),
    ).rejects.toThrow('network down');

    sendToR2.mockRejectedValueOnce('plain text error');
    await expect(
      objectStorage.getObjectDetails({ bucketKind: 'public', storageKey: 'a.webp' }),
    ).rejects.toBe('plain text error');

    sendToR2.mockRejectedValueOnce({ name: 'AccessDenied', $metadata: { httpStatusCode: 403 } });
    await expect(
      objectStorage.getObjectDetails({ bucketKind: 'public', storageKey: 'a.webp' }),
    ).rejects.toMatchObject({ name: 'AccessDenied' });
  });

  it('reads a file into a buffer', async () => {
    const { objectStorage, sendToR2 } = createStorageWithFakeClient();
    sendToR2.mockResolvedValue({
      Body: { transformToByteArray: () => Promise.resolve(new Uint8Array([1, 2, 3])) },
    });

    const fileBuffer = await objectStorage.readObject({
      bucketKind: 'originals',
      storageKey: 'originals/a.jpg',
    });

    expect(fileBuffer).toEqual(Buffer.from([1, 2, 3]));
    expect(readSentCommandInput(sendToR2)).toEqual({
      Bucket: 'originals-bucket',
      Key: 'originals/a.jpg',
    });
  });

  it('fails when R2 returns no file content', async () => {
    const { objectStorage, sendToR2 } = createStorageWithFakeClient();
    sendToR2.mockResolvedValue({});

    await expect(
      objectStorage.readObject({ bucketKind: 'originals', storageKey: 'originals/a.jpg' }),
    ).rejects.toThrow(/no body/);
  });

  it('writes a file with its content type and cache setting', async () => {
    const { objectStorage, sendToR2 } = createStorageWithFakeClient();
    sendToR2.mockResolvedValue({});
    const fileBuffer = Buffer.from('file');

    await objectStorage.writeObject({
      bucketKind: 'public',
      storageKey: 'images/a.webp',
      body: fileBuffer,
      contentType: 'image/webp',
      cacheControl: 'public, max-age=31536000, immutable',
    });

    expect(readSentCommandInput(sendToR2)).toEqual({
      Bucket: 'public-bucket',
      Key: 'images/a.webp',
      Body: fileBuffer,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000, immutable',
    });
  });

  it('deletes a file from the right bucket', async () => {
    const { objectStorage, sendToR2 } = createStorageWithFakeClient();
    sendToR2.mockResolvedValue({});

    await objectStorage.deleteObject({ bucketKind: 'originals', storageKey: 'originals/a.jpg' });

    expect(readSentCommandInput(sendToR2)).toEqual({
      Bucket: 'originals-bucket',
      Key: 'originals/a.jpg',
    });
  });

  it('builds its own client when none is given', () => {
    expect(() => createR2ObjectStorage(environment)).not.toThrow();
  });
});
