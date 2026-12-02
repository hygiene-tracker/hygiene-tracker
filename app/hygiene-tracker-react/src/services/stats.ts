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

/** One card on the stats screen. `negative` marks a value to show in red. */
export type StatCard = { label: string; value: string; negative?: boolean };

/**
 * What the stats screen shows for these stats: four cards, or `null` if the user has never
 * showered, so the screen shows a prompt to log a first shower instead of empty numbers (#95).
 */
export function statCards(stats: Stats): StatCard[] | null {
  if (stats.daysSinceLastShower === null) {
    return null;
  }
  return [
    { label: 'Streak', value: `${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}` },
    { label: 'Score (30 days)', value: String(stats.score), negative: stats.score < 0 },
    { label: 'Last shower', value: describeLastShower(stats.daysSinceLastShower) },
    { label: 'Missed days', value: `${stats.pointsLostToMissedDays} points lost` },
  ];
}

/**
 * How the stats screen describes the last shower, in the wording of #95 ("3 days since last shower").
 *
 * @param daysSinceLastShower whole days since the last shower
 */
export function describeLastShower(daysSinceLastShower: number): string {
  if (daysSinceLastShower === 0) {
    return 'Showered today';
  }
  return `${daysSinceLastShower} ${daysSinceLastShower === 1 ? 'day' : 'days'} since last shower`;
}
