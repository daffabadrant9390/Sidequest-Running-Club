import type { HeroSlideRow, MediaAssetRow } from '../../database/schema.js';
import {
  ApplicationError,
  ResourceNotFoundError,
  ValidationFailedError,
} from '../../errors/application-error.js';
import type { MediaAssetRepository } from '../media-uploads/media-asset-repository.js';
import {
  toMediaAssetResponse,
  type MediaAssetResponse,
} from '../media-uploads/media-asset-response.js';
import type { MediaPurpose } from '../media-uploads/media-upload-rules.js';
import type { HeroSlideRepository } from './hero-slide-repository.js';
import {
  MAX_ACTIVE_HERO_SLIDES,
  type CreateHeroSlideRequest,
  type HeroSlideVisibilityFilter,
  type UpdateHeroSlideRequest,
} from './hero-slide-schemas.js';

export interface HeroSlideResponse {
  id: string;
  headline: string;
  subtitle: string | null;
  buttonLabel: string | null;
  buttonUrl: string | null;
  desktopMedia: MediaAssetResponse | null;
  mobileMedia: MediaAssetResponse | null;
  altText: string;
  focusX: number;
  focusY: number;
  sortOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HeroSlideService {
  createSlide(input: CreateHeroSlideRequest): Promise<HeroSlideResponse>;
  updateSlide(slideId: string, input: UpdateHeroSlideRequest): Promise<HeroSlideResponse>;
  deleteSlide(slideId: string): Promise<void>;
  listSlides(visibility: HeroSlideVisibilityFilter): Promise<{
    slides: HeroSlideResponse[];
    totalCount: number;
    shownCount: number;
    hiddenCount: number;
  }>;
  listActiveSlides(): Promise<HeroSlideResponse[]>;
  reorderSlides(orderedSlideIds: string[]): Promise<HeroSlideResponse[]>;
}

const HERO_MEDIA_PURPOSES: MediaPurpose[] = ['hero-slide-image', 'hero-slide-video'];
const HERO_MOBILE_PURPOSES: MediaPurpose[] = ['hero-slide-image'];

export function createHeroSlideService(dependencies: {
  heroSlideRepository: HeroSlideRepository;
  mediaAssetRepository: MediaAssetRepository;
  publicMediaBaseUrl: string;
}): HeroSlideService {
  const { heroSlideRepository, mediaAssetRepository, publicMediaBaseUrl } = dependencies;

  const toResponses = async (slideRows: HeroSlideRow[]): Promise<HeroSlideResponse[]> => {
    const mediaIds = new Set<string>();
    for (const slideRow of slideRows) {
      mediaIds.add(slideRow.desktopMediaId);
      if (slideRow.mobileMediaId) {
        mediaIds.add(slideRow.mobileMediaId);
      }
    }
    const mediaAssetsById = new Map<string, MediaAssetRow>(
      (await mediaAssetRepository.findMediaAssetsByIds([...mediaIds])).map((row) => [row.id, row]),
    );
    const buildMedia = (mediaId: string | null): MediaAssetResponse | null => {
      const mediaRow = mediaId ? mediaAssetsById.get(mediaId) : undefined;
      return mediaRow ? toMediaAssetResponse(mediaRow, publicMediaBaseUrl) : null;
    };
    return slideRows.map((slideRow) => ({
      id: slideRow.id,
      headline: slideRow.headline,
      subtitle: slideRow.subtitle,
      buttonLabel: slideRow.buttonLabel,
      buttonUrl: slideRow.buttonUrl,
      desktopMedia: buildMedia(slideRow.desktopMediaId),
      mobileMedia: buildMedia(slideRow.mobileMediaId),
      altText: slideRow.altText,
      focusX: slideRow.focusX,
      focusY: slideRow.focusY,
      sortOrder: slideRow.sortOrder,
      active: slideRow.active,
      createdAt: slideRow.createdAt.toISOString(),
      updatedAt: slideRow.updatedAt.toISOString(),
    }));
  };

  const toSingleResponse = async (slideRow: HeroSlideRow): Promise<HeroSlideResponse> => {
    const [response] = await toResponses([slideRow]);
    if (!response) {
      throw new Error('Building a hero slide response returned nothing.');
    }
    return response;
  };

  const assertMedia = async (
    mediaAssetId: string | null | undefined,
    allowedPurposes: MediaPurpose[],
    fieldName: string,
  ): Promise<void> => {
    if (!mediaAssetId) {
      return;
    }
    const mediaAssetRow = await mediaAssetRepository.findMediaAssetById(mediaAssetId);
    if (
      !mediaAssetRow ||
      mediaAssetRow.status !== 'ready' ||
      !allowedPurposes.includes(mediaAssetRow.purpose)
    ) {
      throw new ValidationFailedError(
        `${fieldName}: must be a finished upload made for ${allowedPurposes.join(' or ')}.`,
      );
    }
  };

  const assertActiveLimit = async (wouldBeActive: boolean, wasActive: boolean): Promise<void> => {
    if (wouldBeActive && !wasActive) {
      if ((await heroSlideRepository.countActiveSlides()) >= MAX_ACTIVE_HERO_SLIDES) {
        throw new ApplicationError(
          422,
          'TOO_MANY_ACTIVE_HERO_SLIDES',
          `Only ${MAX_ACTIVE_HERO_SLIDES} slides can be shown at the same time. Hide another slide first.`,
        );
      }
    }
  };

  const findSlideOrThrow = async (slideId: string): Promise<HeroSlideRow> => {
    const slideRow = await heroSlideRepository.findSlideById(slideId);
    if (!slideRow) {
      throw new ResourceNotFoundError('HERO_SLIDE_NOT_FOUND', 'This slide does not exist.');
    }
    return slideRow;
  };

  return {
    async createSlide(input) {
      await assertMedia(input.desktopMediaId, HERO_MEDIA_PURPOSES, 'desktopMediaId');
      await assertMedia(input.mobileMediaId, HERO_MOBILE_PURPOSES, 'mobileMediaId');
      const active = input.active ?? true;
      await assertActiveLimit(active, false);

      const insertedSlide = await heroSlideRepository.insertSlide({
        headline: input.headline,
        subtitle: input.subtitle ?? null,
        buttonLabel: input.buttonLabel ?? null,
        buttonUrl: input.buttonUrl ?? null,
        desktopMediaId: input.desktopMediaId,
        mobileMediaId: input.mobileMediaId ?? null,
        altText: input.altText,
        focusX: input.focusX ?? 50,
        focusY: input.focusY ?? 50,
        active,
        sortOrder: (await heroSlideRepository.findHighestSortOrder()) + 1,
      });
      return toSingleResponse(insertedSlide);
    },

    async updateSlide(slideId, input) {
      const existingSlide = await findSlideOrThrow(slideId);
      await assertMedia(input.desktopMediaId, HERO_MEDIA_PURPOSES, 'desktopMediaId');
      await assertMedia(input.mobileMediaId, HERO_MOBILE_PURPOSES, 'mobileMediaId');
      await assertActiveLimit(input.active ?? existingSlide.active, existingSlide.active);

      const changes = Object.fromEntries(
        Object.entries(input).filter(([, value]) => value !== undefined),
      );
      return toSingleResponse(await heroSlideRepository.updateSlide(slideId, changes));
    },

    async deleteSlide(slideId) {
      await findSlideOrThrow(slideId);
      await heroSlideRepository.deleteSlide(slideId);
    },

    async listSlides(visibility) {
      const [slideRows, totalCount, shownCount] = await Promise.all([
        heroSlideRepository.listSlides({ visibility }),
        heroSlideRepository.countSlides(),
        heroSlideRepository.countActiveSlides(),
      ]);
      return {
        slides: await toResponses(slideRows),
        totalCount,
        shownCount,
        hiddenCount: totalCount - shownCount,
      };
    },

    async listActiveSlides() {
      return toResponses(await heroSlideRepository.listSlides({ visibility: 'shown' }));
    },

    async reorderSlides(orderedSlideIds) {
      const currentSlides = await heroSlideRepository.listSlides({ visibility: 'all' });
      const currentIds = currentSlides.map((slideRow) => slideRow.id);
      const sameSlides =
        orderedSlideIds.length === currentIds.length &&
        new Set(orderedSlideIds).size === currentIds.length &&
        orderedSlideIds.every((slideId) => currentIds.includes(slideId));
      if (!sameSlides) {
        throw new ValidationFailedError('slideIds: must list every slide exactly once.');
      }
      await heroSlideRepository.saveSortOrder(orderedSlideIds);
      return toResponses(await heroSlideRepository.listSlides({ visibility: 'all' }));
    },
  };
}
