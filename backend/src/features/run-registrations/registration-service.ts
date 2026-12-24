import type { RegistrationRow, RunRow } from '../../database/schema.js';
import {
  ConflictError,
  ResourceNotFoundError,
  ValidationFailedError,
} from '../../errors/application-error.js';
import { getRegistrationState } from '../weekly-runs/registration-state.js';
import type { RunRepository } from '../weekly-runs/run-repository.js';
import { buildRegistrationsCsv } from './build-registrations-csv.js';
import type {
  NewRegistrationDetails,
  RegistrationDecision,
  RegistrationRepository,
} from './registration-repository.js';
import type { SubmitRegistrationRequest } from './registration-schemas.js';

/** All details of a registration. Only admins ever see this. */
export interface RegistrationResponse {
  id: string;
  runId: string;
  fullName: string;
  email: string | null;
  whatsappNumber: string;
  instagramHandle: string | null;
  distance: string | null;
  paceGroup: string | null;
  isFirstTime: boolean;
  note: string | null;
  status: RegistrationRow['status'];
  createdAt: string;
}

/** What a runner gets back after registering. It does not repeat the WhatsApp number. */
export interface RegistrationReceipt {
  id: string;
  fullName: string;
  distance: string | null;
  paceGroup: string | null;
}

export interface RegistrationService {
  submitRegistration(
    runId: string,
    input: SubmitRegistrationRequest,
  ): Promise<{ receipt: RegistrationReceipt; wasAlreadyRegistered: boolean }>;
  listRegistrations(
    runId: string,
    filter: {
      search?: string | undefined;
      runnerType?: 'first-timers' | 'returning' | undefined;
      page: number;
      pageSize: number;
    },
  ): Promise<{
    registrations: RegistrationResponse[];
    page: number;
    pageSize: number;
    totalCount: number;
  }>;
  exportRegistrationsCsv(runId: string): Promise<{ fileName: string; csvText: string }>;
  updateRegistrationStatus(
    runId: string,
    registrationId: string,
    status: RegistrationRow['status'],
  ): Promise<RegistrationResponse>;
  deleteRegistration(runId: string, registrationId: string): Promise<void>;
}

function toRegistrationResponse(registrationRow: RegistrationRow): RegistrationResponse {
  return {
    id: registrationRow.id,
    runId: registrationRow.runId,
    fullName: registrationRow.fullName,
    email: registrationRow.email,
    whatsappNumber: registrationRow.whatsappNumber,
    instagramHandle: registrationRow.instagramHandle,
    distance: registrationRow.distance,
    paceGroup: registrationRow.paceGroup,
    isFirstTime: registrationRow.isFirstTime,
    note: registrationRow.note,
    status: registrationRow.status,
    createdAt: registrationRow.createdAt.toISOString(),
  };
}

/** A choice must be one of the options the run offers. Runs without options skip the question. */
function resolveChoice(input: {
  choice: string | null | undefined;
  availableOptions: string[];
  fieldName: string;
}): string | null {
  if (input.availableOptions.length === 0) {
    return null;
  }
  if (!input.choice || !input.availableOptions.includes(input.choice)) {
    throw new ValidationFailedError(
      `${input.fieldName}: choose one of ${input.availableOptions.join(', ')}.`,
    );
  }
  return input.choice;
}

export function createRegistrationService(dependencies: {
  registrationRepository: RegistrationRepository;
  runRepository: RunRepository;
  getCurrentEpochMs: () => number;
}): RegistrationService {
  const { registrationRepository, runRepository, getCurrentEpochMs } = dependencies;

  const findRunOrThrow = async (runId: string): Promise<RunRow> => {
    const foundRun = await runRepository.findRunById(runId);
    if (!foundRun) {
      throw new ResourceNotFoundError('RUN_NOT_FOUND', 'This run does not exist.');
    }
    return foundRun;
  };

  const findRegistrationOrThrow = async (
    runId: string,
    registrationId: string,
  ): Promise<RegistrationRow> => {
    const foundRegistration = await registrationRepository.findRegistration(runId, registrationId);
    if (!foundRegistration) {
      throw new ResourceNotFoundError(
        'REGISTRATION_NOT_FOUND',
        'This registration does not exist.',
      );
    }
    return foundRegistration;
  };

  return {
    async submitRegistration(runId, input) {
      const { registration, wasAlreadyRegistered } = await registrationRepository.registerRunner({
        runId,
        whatsappNumber: input.whatsappNumber,
        email: input.email,
        decide: ({ run, registeredCount, existingRegistration }): RegistrationDecision => {
          if (!run || run.status !== 'published') {
            throw new ResourceNotFoundError('RUN_NOT_FOUND', 'This run does not exist.');
          }
          if (existingRegistration?.status === 'registered') {
            return { action: 'keep-existing' };
          }

          const registrationState = getRegistrationState({
            run,
            registeredCount,
            nowEpochMs: getCurrentEpochMs(),
          });
          if (registrationState === 'full') {
            throw new ConflictError('RUN_FULL', 'This run is full.');
          }
          if (registrationState === 'started') {
            throw new ConflictError('REGISTRATION_CLOSED', 'The run has started.');
          }
          if (registrationState === 'closed-by-admin') {
            throw new ConflictError('REGISTRATION_CLOSED', 'Registration is closed.');
          }

          const details: NewRegistrationDetails = {
            fullName: input.fullName,
            email: input.email,
            whatsappNumber: input.whatsappNumber,
            instagramHandle: input.instagramHandle ?? null,
            distance: resolveChoice({
              choice: input.distance,
              availableOptions: run.distanceOptions,
              fieldName: 'distance',
            }),
            paceGroup: resolveChoice({
              choice: input.paceGroup,
              availableOptions: run.paceGroups,
              fieldName: 'paceGroup',
            }),
            isFirstTime: input.isFirstTime,
            note: input.note ?? null,
          };
          return existingRegistration
            ? { action: 'reactivate', details }
            : { action: 'create', details };
        },
      });

      return {
        receipt: {
          id: registration.id,
          fullName: registration.fullName,
          distance: registration.distance,
          paceGroup: registration.paceGroup,
        },
        wasAlreadyRegistered,
      };
    },

    async listRegistrations(runId, { search, runnerType, page, pageSize }) {
      await findRunOrThrow(runId);
      const { registrations, totalCount } = await registrationRepository.listRegistrations({
        runId,
        search,
        isFirstTime: runnerType === undefined ? undefined : runnerType === 'first-timers',
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      return {
        registrations: registrations.map(toRegistrationResponse),
        page,
        pageSize,
        totalCount,
      };
    },

    async exportRegistrationsCsv(runId) {
      const run = await findRunOrThrow(runId);
      const registeredRunners = await registrationRepository.listRegisteredRunners(runId);
      return {
        fileName: `registrations-${run.slug}.csv`,
        csvText: buildRegistrationsCsv(registeredRunners),
      };
    },

    async updateRegistrationStatus(runId, registrationId, status) {
      await findRegistrationOrThrow(runId, registrationId);
      return toRegistrationResponse(
        await registrationRepository.updateRegistrationStatus(registrationId, status),
      );
    },

    async deleteRegistration(runId, registrationId) {
      await findRegistrationOrThrow(runId, registrationId);
      await registrationRepository.deleteRegistration(registrationId);
    },
  };
}
