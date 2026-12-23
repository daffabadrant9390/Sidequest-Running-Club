import type { MediaAssetRow, RunRow } from '../../database/schema.js';
import {
  ApplicationError,
  ResourceNotFoundError,
  ValidationFailedError,
} from '../../errors/application-error.js';
import type { AuthenticatedUser } from '../authentication/authentication-types.js';
import type { MediaAssetRepository } from '../media-uploads/media-asset-repository.js';
import type { MediaPurpose } from '../media-uploads/media-upload-rules.js';
import { buildRunSlugBase } from './build-run-slug.js';
import type { RunChanges, RunRepository } from './run-repository.js';
import { toRunResponse, type RunResponse } from './run-response.js';
import type { CreateRunRequest, UpdateRunRequest } from './run-schemas.js';
import { addDaysToDateText, formatDateInJakarta } from './run-time.js';

const MAX_SLUG_ATTEMPTS = 50;

interface PagedRuns {
  runs: RunResponse[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface RunService {
  createRun(input: CreateRunRequest, creatingUser: AuthenticatedUser): Promise<RunResponse>;
  updateRun(runId: string, input: UpdateRunRequest): Promise<RunResponse>;
  getRun(runId: string): Promise<RunResponse>;
  listRuns(filter: {
    status?: RunRow['status'] | undefined;
    timeframe?: 'upcoming' | 'past' | undefined;
    page: number;
    pageSize: number;
  }): Promise<PagedRuns>;
  publishRun(runId: string): Promise<RunResponse>;
  unpublishRun(runId: string): Promise<RunResponse>;
  archiveRun(runId: string): Promise<RunResponse>;
  duplicateRun(runId: string, creatingUser: AuthenticatedUser): Promise<RunResponse>;
  getNextPublishedRun(): Promise<RunResponse | null>;
  listPublishedRuns(filter: { page: number; pageSize: number }): Promise<PagedRuns>;
}

export function createRunService(dependencies: {
  runRepository: RunRepository;
  mediaAssetRepository: MediaAssetRepository;
  publicMediaBaseUrl: string;
  getCurrentEpochMs: () => number;
}): RunService {
  const { runRepository, mediaAssetRepository, publicMediaBaseUrl, getCurrentEpochMs } =
    dependencies;

  const collectMediaIds = (runRows: RunRow[]): string[] => {
    const mediaIds = new Set<string>();
    for (const runRow of runRows) {
      for (const mediaId of [
        runRow.bannerMediaId,
        runRow.meetingMapMediaId,
        runRow.routeMapMediaId,
      ]) {
        if (mediaId) {
          mediaIds.add(mediaId);
        }
      }
    }
    return [...mediaIds];
  };

  const toRunResponses = async (runRows: RunRow[]): Promise<RunResponse[]> => {
    const [registeredCountByRunId, mediaAssetRows] = await Promise.all([
      runRepository.countRegisteredRunnersByRunId(runRows.map((runRow) => runRow.id)),
      mediaAssetRepository.findMediaAssetsByIds(collectMediaIds(runRows)),
    ]);
    const mediaAssetsById = new Map<string, MediaAssetRow>(
      mediaAssetRows.map((mediaAssetRow) => [mediaAssetRow.id, mediaAssetRow]),
    );
    const nowEpochMs = getCurrentEpochMs();

    return runRows.map((runRow) =>
      toRunResponse(runRow, {
        registeredCount: registeredCountByRunId.get(runRow.id) ?? 0,
        mediaAssetsById,
        publicMediaBaseUrl,
        nowEpochMs,
      }),
    );
  };

  const toSingleRunResponse = async (runRow: RunRow): Promise<RunResponse> => {
    const [runResponse] = await toRunResponses([runRow]);
    if (!runResponse) {
      throw new Error('Building a run response returned nothing.');
    }
    return runResponse;
  };

  const findRunOrThrow = async (runId: string): Promise<RunRow> => {
    const foundRun = await runRepository.findRunById(runId);
    if (!foundRun) {
      throw new ResourceNotFoundError('RUN_NOT_FOUND', 'This run does not exist.');
    }
    return foundRun;
  };

  /** A media reference must be a finished upload made for this purpose. */
  const assertMediaAssetsMatchPurposes = async (
    references: {
      mediaAssetId: string | null | undefined;
      expectedPurpose: MediaPurpose;
      fieldName: string;
    }[],
  ): Promise<void> => {
    for (const reference of references) {
      if (!reference.mediaAssetId) {
        continue;
      }
      const mediaAssetRow = await mediaAssetRepository.findMediaAssetById(reference.mediaAssetId);
      if (
        !mediaAssetRow ||
        mediaAssetRow.status !== 'ready' ||
        mediaAssetRow.purpose !== reference.expectedPurpose
      ) {
        throw new ValidationFailedError(
          `${reference.fieldName}: must be a finished upload made for ${reference.expectedPurpose}.`,
        );
      }
    }
  };

  const buildUniqueSlug = async (title: string, runDate: string): Promise<string> => {
    const slugBase = buildRunSlugBase(title, runDate);
    for (let attemptNumber = 1; attemptNumber <= MAX_SLUG_ATTEMPTS; attemptNumber += 1) {
      const candidateSlug = attemptNumber === 1 ? slugBase : `${slugBase}-${attemptNumber}`;
      if (!(await runRepository.findRunBySlug(candidateSlug))) {
        return candidateSlug;
      }
    }
    throw new ApplicationError(
      409,
      'SLUG_UNAVAILABLE',
      'Could not find a free address for this run.',
    );
  };

  const assertRunCanBePublished = (runRow: { bannerMediaId: string | null }): void => {
    if (!runRow.bannerMediaId) {
      throw new ApplicationError(
        422,
        'RUN_NOT_READY_TO_PUBLISH',
        'A run needs a banner before it can be published.',
      );
    }
  };

  return {
    async createRun(input, creatingUser) {
      await assertMediaAssetsMatchPurposes([
        {
          mediaAssetId: input.bannerMediaId,
          expectedPurpose: 'weekly-run-banner',
          fieldName: 'bannerMediaId',
        },
        {
          mediaAssetId: input.meetingMapMediaId,
          expectedPurpose: 'weekly-run-map',
          fieldName: 'meetingMapMediaId',
        },
        {
          mediaAssetId: input.routeMapMediaId,
          expectedPurpose: 'weekly-run-map',
          fieldName: 'routeMapMediaId',
        },
      ]);

      const insertedRun = await runRepository.insertRun({
        slug: await buildUniqueSlug(input.title, input.runDate),
        title: input.title,
        kind: input.kind ?? 'weekly',
        runDate: input.runDate,
        kumpulTime: input.kumpulTime,
        distanceOptions: input.distanceOptions ?? [],
        paceGroups: input.paceGroups ?? [],
        capacity: input.capacity ?? null,
        registrationOpen: input.registrationOpen ?? true,
        meetingPointName: input.meetingPointName,
        meetingPointUrl: input.meetingPointUrl ?? null,
        routeUrl: input.routeUrl ?? null,
        bannerMediaId: input.bannerMediaId ?? null,
        meetingMapMediaId: input.meetingMapMediaId ?? null,
        routeMapMediaId: input.routeMapMediaId ?? null,
        description: input.description ?? null,
        status: 'draft',
        createdByUserId: creatingUser.id,
      });
      return toSingleRunResponse(insertedRun);
    },

    async updateRun(runId, input) {
      const existingRun = await findRunOrThrow(runId);

      await assertMediaAssetsMatchPurposes([
        {
          mediaAssetId: input.bannerMediaId,
          expectedPurpose: 'weekly-run-banner',
          fieldName: 'bannerMediaId',
        },
        {
          mediaAssetId: input.meetingMapMediaId,
          expectedPurpose: 'weekly-run-map',
          fieldName: 'meetingMapMediaId',
        },
        {
          mediaAssetId: input.routeMapMediaId,
          expectedPurpose: 'weekly-run-map',
          fieldName: 'routeMapMediaId',
        },
      ]);

      const bannerAfterUpdate =
        input.bannerMediaId === undefined ? existingRun.bannerMediaId : input.bannerMediaId;
      if (existingRun.status === 'published') {
        assertRunCanBePublished({ bannerMediaId: bannerAfterUpdate });
      }

      const changes: RunChanges = Object.fromEntries(
        Object.entries(input).filter(([, changedValue]) => changedValue !== undefined),
      );
      const updatedRun = await runRepository.updateRun(runId, changes);
      return toSingleRunResponse(updatedRun);
    },

    async getRun(runId) {
      return toSingleRunResponse(await findRunOrThrow(runId));
    },

    async listRuns({ status, timeframe, page, pageSize }) {
      const { runs, totalCount } = await runRepository.listRuns({
        status,
        timeframe,
        todayInJakarta: formatDateInJakarta(getCurrentEpochMs()),
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      return { runs: await toRunResponses(runs), page, pageSize, totalCount };
    },

    async publishRun(runId) {
      const existingRun = await findRunOrThrow(runId);
      if (existingRun.status === 'published') {
        return toSingleRunResponse(existingRun);
      }
      assertRunCanBePublished(existingRun);

      const publishedRun = await runRepository.updateRun(runId, {
        status: 'published',
        publishedAt: existingRun.publishedAt ?? new Date(getCurrentEpochMs()),
      });
      return toSingleRunResponse(publishedRun);
    },

    async unpublishRun(runId) {
      await findRunOrThrow(runId);
      return toSingleRunResponse(await runRepository.updateRun(runId, { status: 'draft' }));
    },

    async archiveRun(runId) {
      await findRunOrThrow(runId);
      return toSingleRunResponse(await runRepository.updateRun(runId, { status: 'archived' }));
    },

    /** Copies last week's run as a new draft one week later, so the weekly routine is two edits. */
    async duplicateRun(runId, creatingUser) {
      const sourceRun = await findRunOrThrow(runId);
      const nextRunDate = addDaysToDateText(sourceRun.runDate, 7);

      const duplicatedRun = await runRepository.insertRun({
        slug: await buildUniqueSlug(sourceRun.title, nextRunDate),
        title: sourceRun.title,
        kind: sourceRun.kind,
        runDate: nextRunDate,
        kumpulTime: sourceRun.kumpulTime,
        distanceOptions: sourceRun.distanceOptions,
        paceGroups: sourceRun.paceGroups,
        capacity: sourceRun.capacity,
        registrationOpen: true,
        meetingPointName: sourceRun.meetingPointName,
        meetingPointUrl: sourceRun.meetingPointUrl,
        routeUrl: sourceRun.routeUrl,
        bannerMediaId: sourceRun.bannerMediaId,
        meetingMapMediaId: sourceRun.meetingMapMediaId,
        routeMapMediaId: sourceRun.routeMapMediaId,
        description: sourceRun.description,
        status: 'draft',
        createdByUserId: creatingUser.id,
      });
      return toSingleRunResponse(duplicatedRun);
    },

    async getNextPublishedRun() {
      const nextRun = await runRepository.findNextPublishedRun(
        formatDateInJakarta(getCurrentEpochMs()),
      );
      return nextRun ? toSingleRunResponse(nextRun) : null;
    },

    async listPublishedRuns({ page, pageSize }) {
      const { runs, totalCount } = await runRepository.listPublishedRuns({
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      return { runs: await toRunResponses(runs), page, pageSize, totalCount };
    },
  };
}
