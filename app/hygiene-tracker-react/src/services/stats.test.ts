import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { apiFetch } from '@/services/api-client';

import { STATS_ERROR_MESSAGES, describeLastShower, fetchMyStats, statCards, type Stats } from './stats';

jest.mock('@/services/api-client', () => ({ apiFetch: jest.fn() }));

const mockedApiFetch = jest.mocked(apiFetch);

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('fetchMyStats', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('calls GET /api/me/stats and returns the stats', async () => {
    const stats = { streak: 2, score: 24, daysSinceLastShower: 0, pointsLostToMissedDays: 0 };
    mockedApiFetch.mockResolvedValue(jsonResponse(200, stats));

    await expect(fetchMyStats()).resolves.toEqual({ ok: true, stats });
    expect(mockedApiFetch).toHaveBeenCalledWith('/api/me/stats');
  });

  it.each([
    [401, STATS_ERROR_MESSAGES[401]],
    [403, STATS_ERROR_MESSAGES[403]],
    [404, STATS_ERROR_MESSAGES[404]],
    [500, STATS_ERROR_MESSAGES.server],
    [503, STATS_ERROR_MESSAGES.server],
  ])('turns a %i into a message for the user', async (status, message) => {
    mockedApiFetch.mockResolvedValue(jsonResponse(status, { detail: 'internal detail' }));

    await expect(fetchMyStats()).resolves.toEqual({ ok: false, status, message });
  });

  it('turns a network failure into a message instead of throwing', async () => {
    mockedApiFetch.mockRejectedValue(new TypeError('Network request failed'));

    await expect(fetchMyStats()).resolves.toEqual({
      ok: false,
      status: null,
      message: STATS_ERROR_MESSAGES.network,
    });
  });
});

function stats(overrides: Partial<Stats>): Stats {
  return { streak: 0, score: 0, daysSinceLastShower: 0, pointsLostToMissedDays: 0, ...overrides };
}

describe('statCards', () => {
  it('shows "3 days since last shower" and 6 points lost when the last shower was 3 days ago', () => {
    const cards = statCards(stats({ score: 4, daysSinceLastShower: 3, pointsLostToMissedDays: 6 }));

    expect(cards).toContainEqual({ label: 'Last shower', value: '3 days since last shower' });
    expect(cards).toContainEqual({ label: 'Missed days', value: '6 points lost' });
  });

  it('shows a first-shower prompt instead of numbers for a user who has never showered', () => {
    expect(statCards(stats({ daysSinceLastShower: null }))).toBeNull();
  });

  it('shows the streak and the 30-day score', () => {
    const cards = statCards(stats({ streak: 1, score: 10 }));

    expect(cards).toContainEqual({ label: 'Streak', value: '1 day' });
    expect(cards).toContainEqual({ label: 'Score (30 days)', value: '10', negative: false });
  });

  it('marks a negative score so it shows in red', () => {
    expect(statCards(stats({ score: -12, daysSinceLastShower: 5 }))).toContainEqual({
      label: 'Score (30 days)',
      value: '-12',
      negative: true,
    });
  });
});

describe('describeLastShower', () => {
  it.each([
    [0, 'Showered today'],
    [1, '1 day since last shower'],
    [3, '3 days since last shower'],
  ])('describes %p days as "%s"', (days, text) => {
    expect(describeLastShower(days)).toBe(text);
  });
});
