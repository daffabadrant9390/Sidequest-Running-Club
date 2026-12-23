import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import type { ApplicationEnvironment } from '../../configuration/environment.js';

export type StorageBucketKind = 'public' | 'originals';

export interface StoredObjectDetails {
  sizeInBytes: number;
  contentType: string | undefined;
}

/** The only code that talks to Cloudflare R2. Everything else uses this interface. */
export interface ObjectStorage {
  createUploadUrl(input: {
    bucketKind: StorageBucketKind;
    storageKey: string;
    contentType: string;
    expiresInSeconds: number;
  }): Promise<string>;
  getObjectDetails(input: {
    bucketKind: StorageBucketKind;
    storageKey: string;
  }): Promise<StoredObjectDetails | null>;
  readObject(input: { bucketKind: StorageBucketKind; storageKey: string }): Promise<Buffer>;
  writeObject(input: {
    bucketKind: StorageBucketKind;
    storageKey: string;
    body: Buffer;
    contentType: string;
    cacheControl: string;
  }): Promise<void>;
  deleteObject(input: { bucketKind: StorageBucketKind; storageKey: string }): Promise<void>;
}

type R2Environment = Pick<
  ApplicationEnvironment,
  | 'R2_ACCOUNT_ID'
  | 'R2_ACCESS_KEY_ID'
  | 'R2_SECRET_ACCESS_KEY'
  | 'R2_BUCKET_PUBLIC'
  | 'R2_BUCKET_ORIGINALS'
>;

function isObjectMissingError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const errorName = 'name' in error ? error.name : undefined;
  const httpStatusCode =
    '$metadata' in error && typeof error.$metadata === 'object' && error.$metadata !== null
      ? (error.$metadata as { httpStatusCode?: number }).httpStatusCode
      : undefined;
  return errorName === 'NotFound' || errorName === 'NoSuchKey' || httpStatusCode === 404;
}

export function createR2ObjectStorage(
  environment: R2Environment,
  s3Client: S3Client = new S3Client({
    region: 'auto',
    endpoint: `https://${environment.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: environment.R2_ACCESS_KEY_ID,
      secretAccessKey: environment.R2_SECRET_ACCESS_KEY,
    },
    // R2 does not accept the extra checksum headers newer SDK versions add by default.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  }),
): ObjectStorage {
  const bucketNameByKind: Record<StorageBucketKind, string> = {
    public: environment.R2_BUCKET_PUBLIC,
    originals: environment.R2_BUCKET_ORIGINALS,
  };

  return {
    createUploadUrl({ bucketKind, storageKey, contentType, expiresInSeconds }) {
      const putObjectCommand = new PutObjectCommand({
        Bucket: bucketNameByKind[bucketKind],
        Key: storageKey,
        ContentType: contentType,
      });
      return getSignedUrl(s3Client, putObjectCommand, { expiresIn: expiresInSeconds });
    },

    async getObjectDetails({ bucketKind, storageKey }) {
      try {
        const headResult = await s3Client.send(
          new HeadObjectCommand({ Bucket: bucketNameByKind[bucketKind], Key: storageKey }),
        );
        return { sizeInBytes: headResult.ContentLength ?? 0, contentType: headResult.ContentType };
      } catch (error) {
        if (isObjectMissingError(error)) {
          return null;
        }
        throw error;
      }
    },

    async readObject({ bucketKind, storageKey }) {
      const getResult = await s3Client.send(
        new GetObjectCommand({ Bucket: bucketNameByKind[bucketKind], Key: storageKey }),
      );
      if (!getResult.Body) {
        throw new Error(`Object ${storageKey} has no body.`);
      }
      return Buffer.from(await getResult.Body.transformToByteArray());
    },

    async writeObject({ bucketKind, storageKey, body, contentType, cacheControl }) {
      await s3Client.send(
        new PutObjectCommand({
          Bucket: bucketNameByKind[bucketKind],
          Key: storageKey,
          Body: body,
          ContentType: contentType,
          CacheControl: cacheControl,
        }),
      );
    },

    async deleteObject({ bucketKind, storageKey }) {
      await s3Client.send(
        new DeleteObjectCommand({ Bucket: bucketNameByKind[bucketKind], Key: storageKey }),
      );
    },
  };
}
