import { apiFetch } from '@/services/api-client';

/** The signed-in user's stats, as returned by `GET /api/me/stats` (`Stats` in `docs/openapi.yaml`). */
export type Stats = {
  streak: number;
  score: number;
  /** `null` if the user has never logged a shower. */
  daysSinceLastShower: number | null;
  pointsLostToMissedDays: number;
};

/** Either the stats, or a message to show the user instead. */
export type StatsResult = { ok: true; stats: Stats } | { ok: false; status: number | null; message: string };

/** What the stats screen says for each error status (PRD-5, error states for 401/403/404/500). */
export const STATS_ERROR_MESSAGES = {
  network: "Can't reach the server. Check your connection and try again.",
  401: 'Your session has expired. Please sign in again.',
  403: "You don't have access to these stats.",
  404: 'Your account was not found.',
  server: 'Something went wrong on our side. Please try again in a moment.',
} as const;

/**
 * Loads the signed-in user's stats. Never throws: network failures and error statuses come back
 * as `{ ok: false }` with a message, so the screen only has to show it.
 */
export async function fetchMyStats(): Promise<StatsResult> {
  let response: Response;
  try {
    response = await apiFetch('/api/me/stats');
  } catch {
    return { ok: false, status: null, message: STATS_ERROR_MESSAGES.network };
  }

  if (response.ok) {
    return { ok: true, stats: (await response.json()) as Stats };
  }
  return { ok: false, status: response.status, message: errorMessage(response.status) };
}

function errorMessage(status: number): string {
  if (status === 401 || status === 403 || status === 404) {
    return STATS_ERROR_MESSAGES[status];
  }
  return STATS_ERROR_MESSAGES.server;
}

/**
 * How the stats screen describes the last shower.
 *
 * @param daysSinceLastShower whole days since the last shower, or `null` if there has never been one
 */
export function describeLastShower(daysSinceLastShower: number | null): string {
  if (daysSinceLastShower === null) {
    return 'None yet';
  }
  if (daysSinceLastShower === 0) {
    return 'Today';
  }
  if (daysSinceLastShower === 1) {
    return 'Yesterday';
  }
  return `${daysSinceLastShower} days ago`;
}
