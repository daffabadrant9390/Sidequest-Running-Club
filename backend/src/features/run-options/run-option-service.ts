import type { RunDistanceOptionRow, RunPaceOptionRow } from '../../database/schema.js';
import { ConflictError, ResourceNotFoundError } from '../../errors/application-error.js';
import type { RunOptionRepository } from './run-option-repository.js';
import type { SaveDistanceOptionRequest, SavePaceOptionRequest } from './run-option-schemas.js';

export interface DistanceOptionResponse {
  id: string;
  amount: number;
  unit: RunDistanceOptionRow['unit'];
  /** What runners see and what a run stores, for example "15K" or "800m". */
  label: string;
}

export interface PaceOptionResponse {
  id: string;
  name: string;
}

export interface RunOptionService {
  listDistanceOptions(): Promise<DistanceOptionResponse[]>;
  createDistanceOption(input: SaveDistanceOptionRequest): Promise<DistanceOptionResponse>;
  updateDistanceOption(
    optionId: string,
    input: SaveDistanceOptionRequest,
  ): Promise<DistanceOptionResponse>;
  deleteDistanceOption(optionId: string): Promise<void>;
  listPaceOptions(): Promise<PaceOptionResponse[]>;
  createPaceOption(input: SavePaceOptionRequest): Promise<PaceOptionResponse>;
  updatePaceOption(optionId: string, input: SavePaceOptionRequest): Promise<PaceOptionResponse>;
  deletePaceOption(optionId: string): Promise<void>;
}

/** 15 becomes "15K" and 0.8 kilometres is not special: 800 with unit meter becomes "800m". */
export function buildDistanceLabel(amount: number, unit: RunDistanceOptionRow['unit']): string {
  return `${Number(amount)}${unit === 'k' ? 'K' : 'm'}`;
}

function toDistanceResponse(optionRow: RunDistanceOptionRow): DistanceOptionResponse {
  return {
    id: optionRow.id,
    amount: Number(optionRow.amount),
    unit: optionRow.unit,
    label: optionRow.label,
  };
}

function toPaceResponse(optionRow: RunPaceOptionRow): PaceOptionResponse {
  return { id: optionRow.id, name: optionRow.name };
}

function toMeters(option: DistanceOptionResponse): number {
  return option.unit === 'k' ? option.amount * 1000 : option.amount;
}

export function createRunOptionService(dependencies: {
  runOptionRepository: RunOptionRepository;
}): RunOptionService {
  const { runOptionRepository } = dependencies;

  const findDistanceOrThrow = async (optionId: string): Promise<RunDistanceOptionRow> => {
    const foundOption = await runOptionRepository.findDistanceOption(optionId);
    if (!foundOption) {
      throw new ResourceNotFoundError('DISTANCE_OPTION_NOT_FOUND', 'This distance does not exist.');
    }
    return foundOption;
  };

  const findPaceOrThrow = async (optionId: string): Promise<RunPaceOptionRow> => {
    const foundOption = await runOptionRepository.findPaceOption(optionId);
    if (!foundOption) {
      throw new ResourceNotFoundError('PACE_OPTION_NOT_FOUND', 'This pace group does not exist.');
    }
    return foundOption;
  };

  const assertDistanceLabelFree = async (label: string, ownOptionId: string | null) => {
    const optionWithSameLabel = await runOptionRepository.findDistanceOptionByLabel(label);
    if (optionWithSameLabel && optionWithSameLabel.id !== ownOptionId) {
      throw new ConflictError('DISTANCE_OPTION_EXISTS', `${label} is already in the list.`);
    }
  };

  const assertPaceNameFree = async (name: string, ownOptionId: string | null) => {
    const optionWithSameName = await runOptionRepository.findPaceOptionByName(name);
    if (optionWithSameName && optionWithSameName.id !== ownOptionId) {
      throw new ConflictError('PACE_OPTION_EXISTS', `${name} is already in the list.`);
    }
  };

  return {
    async listDistanceOptions() {
      const optionRows = await runOptionRepository.listDistanceOptions();
      return optionRows.map(toDistanceResponse).sort((a, b) => toMeters(a) - toMeters(b));
    },

    async createDistanceOption({ amount, unit }) {
      const label = buildDistanceLabel(amount, unit);
      await assertDistanceLabelFree(label, null);
      return toDistanceResponse(
        await runOptionRepository.insertDistanceOption({ amount: String(amount), unit, label }),
      );
    },

    async updateDistanceOption(optionId, { amount, unit }) {
      await findDistanceOrThrow(optionId);
      const label = buildDistanceLabel(amount, unit);
      await assertDistanceLabelFree(label, optionId);
      return toDistanceResponse(
        await runOptionRepository.updateDistanceOption(optionId, {
          amount: String(amount),
          unit,
          label,
        }),
      );
    },

    async deleteDistanceOption(optionId) {
      await findDistanceOrThrow(optionId);
      await runOptionRepository.deleteDistanceOption(optionId);
    },

    async listPaceOptions() {
      return (await runOptionRepository.listPaceOptions()).map(toPaceResponse);
    },

    async createPaceOption({ name }) {
      await assertPaceNameFree(name, null);
      return toPaceResponse(await runOptionRepository.insertPaceOption(name));
    },

    async updatePaceOption(optionId, { name }) {
      await findPaceOrThrow(optionId);
      await assertPaceNameFree(name, optionId);
      return toPaceResponse(await runOptionRepository.updatePaceOption(optionId, name));
    },

    async deletePaceOption(optionId) {
      await findPaceOrThrow(optionId);
      await runOptionRepository.deletePaceOption(optionId);
    },
  };
}
