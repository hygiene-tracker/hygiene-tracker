import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { apiFetch } from '@/services/api-client';

import { STATS_ERROR_MESSAGES, describeLastShower, fetchMyStats } from './stats';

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

describe('describeLastShower', () => {
  it.each([
    [null, 'None yet'],
    [0, 'Today'],
    [1, 'Yesterday'],
    [3, '3 days ago'],
  ])('describes %p days as "%s"', (days, text) => {
    expect(describeLastShower(days)).toBe(text);
  });
});
