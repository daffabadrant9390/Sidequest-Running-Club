import type { ContactMessageService } from '../contact-messages/contact-message-service.js';
import type { HeroSlideService } from '../hero-slides/hero-slide-service.js';
import type { RegistrationRepository } from '../run-registrations/registration-repository.js';
import type { RunResponse } from '../weekly-runs/run-response.js';
import type { RunService } from '../weekly-runs/run-service.js';
import { createOverviewService } from './overview-service.js';

describe('overview service', () => {
  it('lists the latest sign-ups of the next run', async () => {
    const nextRun = { id: 'run-1', status: 'published' } as RunResponse;
    const listRegistrations = jest
      .fn()
      .mockResolvedValueOnce({ registrations: [], totalCount: 2 })
      .mockResolvedValueOnce({
        registrations: [
          {
            id: 'registration-1',
            fullName: 'Rani',
            isFirstTime: true,
            createdAt: new Date('2026-12-20T01:00:00Z'),
          },
        ],
        totalCount: 3,
      });

    const overview = await createOverviewService({
      runService: {
        getNextPublishedRun: jest.fn().mockResolvedValue(nextRun),
        listRuns: jest.fn().mockResolvedValue({ runs: [] }),
      } as unknown as RunService,
      registrationRepository: { listRegistrations } as unknown as RegistrationRepository,
      contactMessageService: {
        countNewMessages: jest.fn().mockResolvedValue(4),
      } as unknown as ContactMessageService,
      heroSlideService: {
        listActiveSlides: jest.fn().mockResolvedValue([{}, {}]),
      } as unknown as HeroSlideService,
    }).getOverview();

    expect(overview).toEqual({
      nextRun,
      hasPublishedUpcomingRun: true,
      newMessageCount: 4,
      firstTimerCount: 2,
      latestSignUps: [
        {
          id: 'registration-1',
          fullName: 'Rani',
          isFirstTime: true,
          createdAt: '2026-12-20T01:00:00.000Z',
        },
      ],
      activeHeroSlideCount: 2,
    });
  });
});
