import { apiFetch } from '@/services/api-client';

/** One row of the leaderboard (`LeaderboardEntry` in `docs/openapi.yaml`). Never includes an email. */
export type LeaderboardEntry = {
  userId: number;
  rank: number;
  displayName: string | null;
  avatar: string | null;
  score: number | null;
  streak: number | null;
};

/** The top 10 by 30-day score, and every user tied for the lowest score (PRD-6). */
export type LeaderboardResponse = {
  top: LeaderboardEntry[];
  losers: LeaderboardEntry[];
};

/**
 * Loads the leaderboard from `GET /api/leaderboard`.
 *
 * @returns the top users and the losers
 * @throws Error with a message to show the user if the request fails
 */
export async function fetchLeaderboard(): Promise<LeaderboardResponse> {
  const path = '/api/leaderboard';
  const response = await apiFetch(path);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired. Please sign in again.');
    }
    throw new Error(`Unable to load leaderboard (${response.status})`);
  }

  const payload: unknown = await response.json();
  const top = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object' && Array.isArray((payload as LeaderboardResponse).top)
      ? (payload as LeaderboardResponse).top
      : null;

  if (!top) {
    throw new Error('Leaderboard response did not contain a top array');
  }

  return Array.isArray(payload)
    ? { top: payload as LeaderboardEntry[], losers: [] }
    : { ...(payload as LeaderboardResponse), top };
}
