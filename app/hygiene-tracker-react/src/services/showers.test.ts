import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { apiFetch } from '@/services/api-client';

import {
  describeShower,
  fetchMyShowers,
  HISTORY_ERROR_MESSAGES,
  HISTORY_PAGE_SIZE,
  logShower,
  SHOWER_ERROR_MESSAGES,
  type LogShowerRequest,
} from './showers';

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

describe('fetchMyShowers', () => {
  const page = {
    content: [responseBody.shower],
    page: 1,
    size: HISTORY_PAGE_SIZE,
    totalElements: 11,
    totalPages: 2,
  };

  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('requests the given page of GET /api/showers and returns it', async () => {
    mockedApiFetch.mockResolvedValue(jsonResponse(200, page));

    await expect(fetchMyShowers(1)).resolves.toEqual({ ok: true, page });

    expect(mockedApiFetch).toHaveBeenCalledWith(`/api/showers?page=1&size=${HISTORY_PAGE_SIZE}`);
  });

  it('loads the first page by default', async () => {
    mockedApiFetch.mockResolvedValue(jsonResponse(200, { ...page, page: 0 }));

    await fetchMyShowers();

    expect(mockedApiFetch).toHaveBeenCalledWith(`/api/showers?page=0&size=${HISTORY_PAGE_SIZE}`);
  });

  it.each([
    [401, HISTORY_ERROR_MESSAGES[401]],
    [403, HISTORY_ERROR_MESSAGES[403]],
    [404, HISTORY_ERROR_MESSAGES[404]],
    [500, HISTORY_ERROR_MESSAGES.server],
  ])('returns a message for HTTP status %i', async (status, message) => {
    mockedApiFetch.mockResolvedValue(jsonResponse(status, {}));

    await expect(fetchMyShowers()).resolves.toEqual({ ok: false, status, message });
  });

  it('turns a network failure into a message instead of throwing', async () => {
    mockedApiFetch.mockRejectedValue(new TypeError('Network request failed'));

    await expect(fetchMyShowers()).resolves.toEqual({
      ok: false,
      status: null,
      message: HISTORY_ERROR_MESSAGES.network,
    });
  });
});

describe('describeShower', () => {
  it('shows the logged date, the minutes and the products used', () => {
    expect(describeShower(responseBody.shower)).toEqual({
      date: 'Dec 3, 2026',
      summary: '10 min, Shampoo, Body wash',
    });
  });

  it('says when no products were used', () => {
    expect(
      describeShower({ ...responseBody.shower, shampoo: false, bodyWash: false, localDate: '2026-01-31' })
    ).toEqual({ date: 'Jan 31, 2026', summary: '10 min, No products' });
  });
});
