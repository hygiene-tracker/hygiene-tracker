import { apiFetch } from '@/services/api-client';

export type LogShowerRequest = {
  minutes: number;
  localDate: string;
  shampoo: boolean;
  conditioner: boolean;
  bodyWash: boolean;
  exfoliant: boolean;
};

export type LoggedShower = {
  id: number;
  minutes: number;
  localDate: string;
  loggedAt: string;
  shampoo: boolean;
  conditioner: boolean;
  bodyWash: boolean;
  exfoliant: boolean;
};

export type LogShowerResponse = {
  shower: LoggedShower;
  stats: {
    streak: number;
    score: number;
    daysSinceLastShower: number | null;
    pointsLostToMissedDays: number;
  };
};

export type LogShowerResult =
  | { ok: true; data: LogShowerResponse }
  | { ok: false; status: number | null; message: string };

export const SHOWER_ERROR_MESSAGES = {
  network: "Can't reach the server. Check your connection and try again.",
  400: 'Please check the shower details and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: "You don't have permission to log this shower.",
  404: 'Your account was not found.',
  server: 'Something went wrong on our side. Please try again in a moment.',
} as const;

/** Logs a shower for the signed-in user. Never throws for network or HTTP errors. */
export async function logShower(request: LogShowerRequest): Promise<LogShowerResult> {
  let response: Response;

  try {
    response = await apiFetch('/api/showers', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  } catch {
    return { ok: false, status: null, message: SHOWER_ERROR_MESSAGES.network };
  }

  if (response.ok) {
    return { ok: true, data: (await response.json()) as LogShowerResponse };
  }

  const problem = (await response.json().catch(() => null)) as { detail?: string } | null;
  const message =
    problem?.detail ||
    (response.status === 400 || response.status === 401 || response.status === 403 || response.status === 404
      ? SHOWER_ERROR_MESSAGES[response.status]
      : SHOWER_ERROR_MESSAGES.server);

  return { ok: false, status: response.status, message };
}