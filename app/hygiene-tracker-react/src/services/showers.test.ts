import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { apiFetch } from '@/services/api-client';

import { logShower, SHOWER_ERROR_MESSAGES, type LogShowerRequest } from './showers';

jest.mock('@/services/api-client', () => ({ apiFetch: jest.fn() }));

const mockedApiFetch = jest.mocked(apiFetch);

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const request: LogShowerRequest = {
  minutes: 10,
  localDate: '2026-12-03',
  shampoo: true,
  conditioner: false,
  bodyWash: true,
  exfoliant: false,
};

const responseBody = {
  shower: {
    id: 1,
    minutes: 10,
    localDate: '2026-12-03',
    loggedAt: '2026-12-03T08:00:00Z',
    shampoo: true,
    conditioner: false,
    bodyWash: true,
    exfoliant: false,
  },
  stats: {
    streak: 1,
    score: 10,
    daysSinceLastShower: 0,
    pointsLostToMissedDays: 0,
  },
};

describe('logShower', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('sends POST /api/showers with the request and returns the response', async () => {
    mockedApiFetch.mockResolvedValue(jsonResponse(201, responseBody));

    await expect(logShower(request)).resolves.toEqual({
      ok: true,
      data: responseBody,
    });

    expect(mockedApiFetch).toHaveBeenCalledWith('/api/showers', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  });

  it('uses the API validation detail when the request is rejected', async () => {
    mockedApiFetch.mockResolvedValue(
      jsonResponse(400, { detail: 'Minutes must be between 1 and 120.' })
    );

    await expect(logShower(request)).resolves.toEqual({
      ok: false,
      status: 400,
      message: 'Minutes must be between 1 and 120.',
    });
  });

  it.each([
    [400, SHOWER_ERROR_MESSAGES[400]],
    [401, SHOWER_ERROR_MESSAGES[401]],
    [403, SHOWER_ERROR_MESSAGES[403]],
    [404, SHOWER_ERROR_MESSAGES[404]],
    [500, SHOWER_ERROR_MESSAGES.server],
    [503, SHOWER_ERROR_MESSAGES.server],
  ])('returns a fallback message for HTTP status %i', async (status, message) => {
    mockedApiFetch.mockResolvedValue(jsonResponse(status, {}));

    await expect(logShower(request)).resolves.toEqual({
      ok: false,
      status,
      message,
    });
  });

  it('turns a network failure into a message instead of throwing', async () => {
    mockedApiFetch.mockRejectedValue(new TypeError('Network request failed'));

    await expect(logShower(request)).resolves.toEqual({
      ok: false,
      status: null,
      message: SHOWER_ERROR_MESSAGES.network,
    });
  });
});