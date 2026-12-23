import type { ObjectStorage, StorageBucketKind } from '../features/media-uploads/object-storage.js';

interface StoredTestObject {
  body: Buffer;
  contentType: string;
}

/** A fake Cloudflare R2 that keeps files in memory. Used only by tests. */
export function createInMemoryObjectStorage() {
  const storedObjects = new Map<string, StoredTestObject>();
  const buildMapKey = (bucketKind: StorageBucketKind, storageKey: string): string =>
    `${bucketKind}:${storageKey}`;

  const objectStorage: ObjectStorage = {
    createUploadUrl({ bucketKind, storageKey, expiresInSeconds }) {
      return Promise.resolve(
        `https://r2.example.test/${bucketKind}/${storageKey}?expires=${expiresInSeconds}`,
      );
    },
    getObjectDetails({ bucketKind, storageKey }) {
      const storedObject = storedObjects.get(buildMapKey(bucketKind, storageKey));
      return Promise.resolve(
        storedObject
          ? { sizeInBytes: storedObject.body.length, contentType: storedObject.contentType }
          : null,
      );
    },
    readObject({ bucketKind, storageKey }) {
      const storedObject = storedObjects.get(buildMapKey(bucketKind, storageKey));
      return storedObject
        ? Promise.resolve(storedObject.body)
        : Promise.reject(new Error(`No object at ${storageKey}`));
    },
    writeObject({ bucketKind, storageKey, body, contentType }) {
      storedObjects.set(buildMapKey(bucketKind, storageKey), { body, contentType });
      return Promise.resolve();
    },
    deleteObject({ bucketKind, storageKey }) {
      storedObjects.delete(buildMapKey(bucketKind, storageKey));
      return Promise.resolve();
    },
  };

  return {
    objectStorage,
    hasObject: (bucketKind: StorageBucketKind, storageKey: string): boolean =>
      storedObjects.has(buildMapKey(bucketKind, storageKey)),
    /** Pretends the browser uploaded a file with the presigned address. */
    simulateBrowserUpload(input: {
      bucketKind: StorageBucketKind;
      storageKey: string;
      body: Buffer;
      contentType: string | undefined;
    }): void {
      storedObjects.set(buildMapKey(input.bucketKind, input.storageKey), {
        body: input.body,
        contentType: input.contentType as string,
      });
    },
    getObjectBody: (bucketKind: StorageBucketKind, storageKey: string): Buffer | undefined =>
      storedObjects.get(buildMapKey(bucketKind, storageKey))?.body,
  };
}
