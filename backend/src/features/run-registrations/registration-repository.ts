import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { registrations, runs, type RegistrationRow, type RunRow } from '../../database/schema.js';

export interface NewRegistrationDetails {
  fullName: string;
  email: string;
  whatsappNumber: string;
  instagramHandle: string | null;
  distance: string | null;
  paceGroup: string | null;
  isFirstTime: boolean;
  note: string | null;
}

/** What the service decides after looking at the locked run and the current count. */
export type RegistrationDecision =
  | { action: 'create'; details: NewRegistrationDetails }
  | { action: 'reactivate'; details: NewRegistrationDetails }
  | { action: 'keep-existing' };

export interface RegistrationRepository {
  /**
   * Locks the run row, then lets `decide` look at the run, the current count and any earlier
   * registration with the same email or the same number. Two people sending at the same moment are handled one after
   * the other, so the last spot can never be given twice. `decide` throws to reject.
   */
  registerRunner(input: {
    runId: string;
    whatsappNumber: string;
    email: string;
    decide: (context: {
      run: RunRow | null;
      registeredCount: number;
      existingRegistration: RegistrationRow | null;
    }) => RegistrationDecision;
  }): Promise<{ registration: RegistrationRow; wasAlreadyRegistered: boolean }>;
  listRegistrations(filter: {
    runId: string;
    search: string | undefined;
    isFirstTime: boolean | undefined;
    limit: number;
    offset: number;
  }): Promise<{ registrations: RegistrationRow[]; totalCount: number }>;
  listRegisteredRunners(runId: string): Promise<RegistrationRow[]>;
  findRegistration(runId: string, registrationId: string): Promise<RegistrationRow | null>;
  updateRegistrationStatus(
    registrationId: string,
    status: RegistrationRow['status'],
  ): Promise<RegistrationRow>;
  deleteRegistration(registrationId: string): Promise<void>;
}

function escapeLikePattern(searchText: string): string {
  return searchText.replace(/[\\%_]/g, (specialCharacter) => `\\${specialCharacter}`);
}

export function createRegistrationRepository(database: DatabaseConnection): RegistrationRepository {
  return {
    async registerRunner({ runId, whatsappNumber, email, decide }) {
      return database.transaction(async (transaction) => {
        const [lockedRun] = await transaction
          .select()
          .from(runs)
          .where(eq(runs.id, runId))
          .for('update');

        // The same person can come back with the same email or the same number. Either counts.
        const earlierRegistrations = lockedRun
          ? await transaction
              .select()
              .from(registrations)
              .where(
                and(
                  eq(registrations.runId, runId),
                  or(
                    eq(registrations.email, email),
                    eq(registrations.whatsappNumber, whatsappNumber),
                  ),
                ),
              )
          : [];
        const existingRegistration =
          earlierRegistrations.find((earlier) => earlier.status === 'registered') ??
          earlierRegistrations[0];

        const [registeredCountRow] = await transaction
          .select({ registeredCount: count() })
          .from(registrations)
          .where(and(eq(registrations.runId, runId), eq(registrations.status, 'registered')));

        const decision = decide({
          run: lockedRun ?? null,
          registeredCount: registeredCountRow?.registeredCount ?? 0,
          existingRegistration: existingRegistration ?? null,
        });

        if (decision.action === 'keep-existing') {
          if (!existingRegistration) {
            throw new Error('Cannot keep a registration that does not exist.');
          }
          return { registration: existingRegistration, wasAlreadyRegistered: true };
        }

        if (decision.action === 'reactivate') {
          if (!existingRegistration) {
            throw new Error('Cannot reactivate a registration that does not exist.');
          }
          const [reactivatedRegistration] = await transaction
            .update(registrations)
            .set({ ...decision.details, status: 'registered' })
            .where(eq(registrations.id, existingRegistration.id))
            .returning();
          if (!reactivatedRegistration) {
            throw new Error('Reactivating a registration returned no row.');
          }
          return { registration: reactivatedRegistration, wasAlreadyRegistered: false };
        }

        const [createdRegistration] = await transaction
          .insert(registrations)
          .values({ ...decision.details, runId })
          .returning();
        if (!createdRegistration) {
          throw new Error('Inserting a registration returned no row.');
        }
        return { registration: createdRegistration, wasAlreadyRegistered: false };
      });
    },

    async listRegistrations({ runId, search, isFirstTime, limit, offset }) {
      const filterCondition = and(
        eq(registrations.runId, runId),
        search ? ilike(registrations.fullName, `%${escapeLikePattern(search)}%`) : undefined,
        isFirstTime === undefined ? undefined : eq(registrations.isFirstTime, isFirstTime),
      );

      const [pageRows, [countRow]] = await Promise.all([
        database
          .select()
          .from(registrations)
          .where(filterCondition)
          .orderBy(desc(registrations.createdAt), desc(registrations.id))
          .limit(limit)
          .offset(offset),
        database.select({ totalCount: count() }).from(registrations).where(filterCondition),
      ]);
      return { registrations: pageRows, totalCount: countRow?.totalCount ?? 0 };
    },

    async listRegisteredRunners(runId) {
      return database
        .select()
        .from(registrations)
        .where(and(eq(registrations.runId, runId), eq(registrations.status, 'registered')))
        .orderBy(asc(registrations.createdAt), asc(registrations.id));
    },

    async findRegistration(runId, registrationId) {
      const [foundRegistration] = await database
        .select()
        .from(registrations)
        .where(and(eq(registrations.runId, runId), eq(registrations.id, registrationId)));
      return foundRegistration ?? null;
    },

    async updateRegistrationStatus(registrationId, status) {
      const [updatedRegistration] = await database
        .update(registrations)
        .set({ status })
        .where(eq(registrations.id, registrationId))
        .returning();
      if (!updatedRegistration) {
        throw new Error(`Registration ${registrationId} does not exist.`);
      }
      return updatedRegistration;
    },

    async deleteRegistration(registrationId) {
      await database.delete(registrations).where(eq(registrations.id, registrationId));
    },
  };
}
