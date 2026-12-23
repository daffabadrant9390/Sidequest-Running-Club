import type { ContactMessageService } from '../contact-messages/contact-message-service.js';
import type { HeroSlideService } from '../hero-slides/hero-slide-service.js';
import type { RegistrationRepository } from '../run-registrations/registration-repository.js';
import type { RunResponse } from '../weekly-runs/run-response.js';
import type { RunService } from '../weekly-runs/run-service.js';

export interface OverviewResponse {
  /** The next published run, or else the next draft. Null when no upcoming run exists. */
  nextRun: RunResponse | null;
  /** False when visitors have no published run to sign up for. The dashboard warns about it. */
  hasPublishedUpcomingRun: boolean;
  newMessageCount: number;
  firstTimerCount: number;
  latestSignUps: {
    id: string;
    fullName: string;
    isFirstTime: boolean;
    createdAt: string;
  }[];
  activeHeroSlideCount: number;
}

export interface OverviewService {
  getOverview(): Promise<OverviewResponse>;
}

const LATEST_SIGN_UP_COUNT = 5;

export function createOverviewService(dependencies: {
  runService: RunService;
  registrationRepository: RegistrationRepository;
  contactMessageService: ContactMessageService;
  heroSlideService: HeroSlideService;
}): OverviewService {
  const { runService, registrationRepository, contactMessageService, heroSlideService } =
    dependencies;

  return {
    async getOverview() {
      const [nextPublishedRun, upcomingRuns, newMessageCount, activeSlides] = await Promise.all([
        runService.getNextPublishedRun(),
        runService.listRuns({ timeframe: 'upcoming', page: 1, pageSize: 20 }),
        contactMessageService.countNewMessages(),
        heroSlideService.listActiveSlides(),
      ]);
      const nextRun =
        nextPublishedRun ?? upcomingRuns.runs.find((run) => run.status === 'draft') ?? null;

      let firstTimerCount = 0;
      let latestSignUps: OverviewResponse['latestSignUps'] = [];
      if (nextRun) {
        const [firstTimers, latest] = await Promise.all([
          registrationRepository.listRegistrations({
            runId: nextRun.id,
            search: undefined,
            isFirstTime: true,
            limit: 1,
            offset: 0,
          }),
          registrationRepository.listRegistrations({
            runId: nextRun.id,
            search: undefined,
            isFirstTime: undefined,
            limit: LATEST_SIGN_UP_COUNT,
            offset: 0,
          }),
        ]);
        firstTimerCount = firstTimers.totalCount;
        latestSignUps = latest.registrations.map((registration) => ({
          id: registration.id,
          fullName: registration.fullName,
          isFirstTime: registration.isFirstTime,
          createdAt: registration.createdAt.toISOString(),
        }));
      }

      return {
        nextRun,
        hasPublishedUpcomingRun: nextPublishedRun !== null,
        newMessageCount,
        firstTimerCount,
        latestSignUps,
        activeHeroSlideCount: activeSlides.length,
      };
    },
  };
}
