import type { GalleryItemRow, MediaAssetRow } from '../../database/schema.js';
import { ResourceNotFoundError, ValidationFailedError } from '../../errors/application-error.js';
import type { MediaAssetRepository } from '../media-uploads/media-asset-repository.js';
import {
  toMediaAssetResponse,
  type MediaAssetResponse,
} from '../media-uploads/media-asset-response.js';
import type { GalleryRepository } from './gallery-repository.js';
import type {
  CreateGalleryItemRequest,
  GalleryVisibilityFilter,
  UpdateGalleryItemRequest,
} from './gallery-schemas.js';

export interface GalleryItemResponse {
  id: string;
  media: MediaAssetResponse | null;
  caption: string | null;
  altText: string | null;
  tag: string;
  sortOrder: number;
  published: boolean;
  createdAt: string;
}

export interface PagedGalleryItems {
  items: GalleryItemResponse[];
  page: number;
  pageSize: number;
  totalCount: number;
  tags: { tag: string; itemCount: number }[];
}

export interface GalleryService {
  createItem(input: CreateGalleryItemRequest): Promise<GalleryItemResponse>;
  updateItem(itemId: string, input: UpdateGalleryItemRequest): Promise<GalleryItemResponse>;
  deleteItem(itemId: string): Promise<void>;
  listItems(filter: {
    tag?: string | undefined;
    /** Public visitors only ever get the items that are shown, whatever `visibility` says. */
    publishedOnly: boolean;
    visibility?: GalleryVisibilityFilter | undefined;
    page: number;
    pageSize: number;
  }): Promise<PagedGalleryItems>;
  getSummary(): Promise<{
    photoCount: number;
    videoCount: number;
    shownCount: number;
    hiddenCount: number;
  }>;
  reorderItems(orderedItemIds: string[]): Promise<void>;
}

/** The most items the order screen can arrange in one save. */
export const MAX_REORDERABLE_ITEMS = 2000;

const GALLERY_PURPOSES = ['gallery-photo', 'gallery-video'];

export function createGalleryService(dependencies: {
  galleryRepository: GalleryRepository;
  mediaAssetRepository: MediaAssetRepository;
  publicMediaBaseUrl: string;
}): GalleryService {
  const { galleryRepository, mediaAssetRepository, publicMediaBaseUrl } = dependencies;

  const toResponses = async (itemRows: GalleryItemRow[]): Promise<GalleryItemResponse[]> => {
    const mediaAssetsById = new Map<string, MediaAssetRow>(
      (await mediaAssetRepository.findMediaAssetsByIds(itemRows.map((row) => row.mediaId))).map(
        (row) => [row.id, row],
      ),
    );
    return itemRows.map((itemRow) => {
      const mediaRow = mediaAssetsById.get(itemRow.mediaId);
      return {
        id: itemRow.id,
        media: mediaRow ? toMediaAssetResponse(mediaRow, publicMediaBaseUrl) : null,
        caption: itemRow.caption,
        altText: itemRow.altText,
        tag: itemRow.tag,
        sortOrder: itemRow.sortOrder,
        published: itemRow.published,
        createdAt: itemRow.createdAt.toISOString(),
      };
    });
  };

  const toSingleResponse = async (itemRow: GalleryItemRow): Promise<GalleryItemResponse> => {
    const [response] = await toResponses([itemRow]);
    if (!response) {
      throw new Error('Building a gallery item response returned nothing.');
    }
    return response;
  };

  const findItemOrThrow = async (itemId: string): Promise<GalleryItemRow> => {
    const itemRow = await galleryRepository.findItemById(itemId);
    if (!itemRow) {
      throw new ResourceNotFoundError(
        'GALLERY_ITEM_NOT_FOUND',
        'This gallery item does not exist.',
      );
    }
    return itemRow;
  };

  return {
    async createItem(input) {
      const mediaAssetRow = await mediaAssetRepository.findMediaAssetById(input.mediaId);
      if (
        !mediaAssetRow ||
        mediaAssetRow.status !== 'ready' ||
        !GALLERY_PURPOSES.includes(mediaAssetRow.purpose)
      ) {
        throw new ValidationFailedError(
          'mediaId: must be a finished upload made for gallery-photo or gallery-video.',
        );
      }
      // New items go to the top of the gallery.
      const insertedItem = await galleryRepository.insertItem({
        mediaId: input.mediaId,
        caption: input.caption ?? null,
        altText: input.altText ?? null,
        tag: input.tag,
        published: input.published ?? true,
        sortOrder: (await galleryRepository.findLowestSortOrder()) - 1,
      });
      return toSingleResponse(insertedItem);
    },

    async updateItem(itemId, input) {
      await findItemOrThrow(itemId);
      const changes = Object.fromEntries(
        Object.entries(input).filter(([, value]) => value !== undefined),
      );
      return toSingleResponse(await galleryRepository.updateItem(itemId, changes));
    },

    async deleteItem(itemId) {
      await findItemOrThrow(itemId);
      await galleryRepository.deleteItem(itemId);
    },

    async listItems({ tag, publishedOnly, visibility = 'all', page, pageSize }) {
      const [{ items, totalCount }, tags] = await Promise.all([
        galleryRepository.listItems({
          tag,
          visibility: publishedOnly ? 'shown' : visibility,
          limit: pageSize,
          offset: (page - 1) * pageSize,
        }),
        galleryRepository.listTagCounts({ publishedOnly }),
      ]);
      return { items: await toResponses(items), page, pageSize, totalCount, tags };
    },

    getSummary: () => galleryRepository.countItemsByMediaKind(),

    async reorderItems(orderedItemIds) {
      const { items: currentItems } = await galleryRepository.listItems({
        tag: undefined,
        visibility: 'all',
        limit: MAX_REORDERABLE_ITEMS,
        offset: 0,
      });
      const currentIds = new Set(currentItems.map((itemRow) => itemRow.id));
      const sameItems =
        orderedItemIds.length === currentIds.size &&
        new Set(orderedItemIds).size === currentIds.size &&
        orderedItemIds.every((itemId) => currentIds.has(itemId));
      if (!sameItems) {
        throw new ValidationFailedError('itemIds: must list every gallery item exactly once.');
      }
      await galleryRepository.saveSortOrder(orderedItemIds);
    },
  };
}
