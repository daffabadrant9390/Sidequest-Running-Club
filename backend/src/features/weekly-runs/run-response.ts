import type { MediaAssetRow, RunRow } from '../../database/schema.js';
import { buildPublicMediaUrl } from '../media-uploads/media-asset-response.js';
import { getRegistrationState, type RegistrationState } from './registration-state.js';
import { getRunStartsAtEpochMs, toHoursAndMinutes } from './run-time.js';

export interface RunMediaResponse {
  mediaAssetId: string;
  publicUrl: string;
  widthInPixels: number | null;
  heightInPixels: number | null;
}

/** What the API returns for one run, for the dashboard and for the public site. */
export interface RunResponse {
  id: string;
  slug: string;
  title: string;
  kind: RunRow['kind'];
  status: RunRow['status'];
  runDate: string;
  kumpulTime: string;
  startsAt: string;
  distanceOptions: string[];
  paceGroups: string[];
  capacity: number | null;
  registeredCount: number;
  spotsLeft: number | null;
  registrationOpen: boolean;
  registrationState: RegistrationState;
  meetingPointName: string;
  meetingPointUrl: string | null;
  routeUrl: string | null;
  description: string | null;
  banner: RunMediaResponse | null;
  meetingMap: RunMediaResponse | null;
  routeMap: RunMediaResponse | null;
  publishedAt: string | null;
}

function toRunMediaResponse(
  mediaAssetId: string | null,
  mediaAssetsById: Map<string, MediaAssetRow>,
  publicMediaBaseUrl: string,
): RunMediaResponse | null {
  if (!mediaAssetId) {
    return null;
  }
  const mediaAssetRow = mediaAssetsById.get(mediaAssetId);
  if (!mediaAssetRow?.publicStorageKey) {
    return null;
  }
  return {
    mediaAssetId,
    publicUrl: buildPublicMediaUrl(publicMediaBaseUrl, mediaAssetRow.publicStorageKey),
    widthInPixels: mediaAssetRow.widthInPixels,
    heightInPixels: mediaAssetRow.heightInPixels,
  };
}

export function toRunResponse(
  runRow: RunRow,
  context: {
    registeredCount: number;
    mediaAssetsById: Map<string, MediaAssetRow>;
    publicMediaBaseUrl: string;
    nowEpochMs: number;
  },
): RunResponse {
  const { registeredCount, mediaAssetsById, publicMediaBaseUrl, nowEpochMs } = context;

  return {
    id: runRow.id,
    slug: runRow.slug,
    title: runRow.title,
    kind: runRow.kind,
    status: runRow.status,
    runDate: runRow.runDate,
    kumpulTime: toHoursAndMinutes(runRow.kumpulTime),
    startsAt: new Date(getRunStartsAtEpochMs(runRow.runDate, runRow.kumpulTime)).toISOString(),
    distanceOptions: runRow.distanceOptions,
    paceGroups: runRow.paceGroups,
    capacity: runRow.capacity,
    registeredCount,
    spotsLeft: runRow.capacity === null ? null : Math.max(runRow.capacity - registeredCount, 0),
    registrationOpen: runRow.registrationOpen,
    registrationState: getRegistrationState({ run: runRow, registeredCount, nowEpochMs }),
    meetingPointName: runRow.meetingPointName,
    meetingPointUrl: runRow.meetingPointUrl,
    routeUrl: runRow.routeUrl,
    description: runRow.description,
    banner: toRunMediaResponse(runRow.bannerMediaId, mediaAssetsById, publicMediaBaseUrl),
    meetingMap: toRunMediaResponse(runRow.meetingMapMediaId, mediaAssetsById, publicMediaBaseUrl),
    routeMap: toRunMediaResponse(runRow.routeMapMediaId, mediaAssetsById, publicMediaBaseUrl),
    publishedAt: runRow.publishedAt?.toISOString() ?? null,
  };
}
