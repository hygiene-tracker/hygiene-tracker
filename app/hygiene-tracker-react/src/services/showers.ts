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
/** One page of the signed-in user's showers, as returned by `GET /api/showers` (`ShowerPage` in `docs/openapi.yaml`). */
export type ShowerPage = {
  content: LoggedShower[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

/** Either a page of showers, or a message to show the user instead. */
export type ShowerHistoryResult =
  | { ok: true; page: ShowerPage }
  | { ok: false; status: number | null; message: string };

/** What the shower history says for each error status (PRD-4, error states for 401/403/404/500). */
export const HISTORY_ERROR_MESSAGES = {
  network: "Can't reach the server. Check your connection and try again.",
  401: 'Your session has expired. Please sign in again.',
  403: "You don't have access to this shower history.",
  404: 'Your account was not found.',
  server: 'Something went wrong on our side. Please try again in a moment.',
} as const;

/** How many showers the history loads at a time. */
export const HISTORY_PAGE_SIZE = 10;

/**
 * Loads one page of the signed-in user's showers, newest first (PRD-4, #43). Never throws:
 * network failures and error statuses come back as `{ ok: false }` with a message.
 *
 * @param page the page to load, starting at 0
 */
export async function fetchMyShowers(page = 0): Promise<ShowerHistoryResult> {
  let response: Response;
  try {
    response = await apiFetch(`/api/showers?page=${page}&size=${HISTORY_PAGE_SIZE}`);
  } catch {
    return { ok: false, status: null, message: HISTORY_ERROR_MESSAGES.network };
  }

  if (response.ok) {
    return { ok: true, page: (await response.json()) as ShowerPage };
  }

  const message =
    response.status === 401 || response.status === 403 || response.status === 404
      ? HISTORY_ERROR_MESSAGES[response.status]
      : HISTORY_ERROR_MESSAGES.server;
  return { ok: false, status: response.status, message };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const PRODUCT_LABELS: { key: 'shampoo' | 'conditioner' | 'bodyWash' | 'exfoliant'; label: string }[] = [
  { key: 'shampoo', label: 'Shampoo' },
  { key: 'conditioner', label: 'Conditioner' },
  { key: 'bodyWash', label: 'Body wash' },
  { key: 'exfoliant', label: 'Exfoliant' },
];

/**
 * How one row of the shower history reads, e.g. `{ date: 'Dec 9, 2026', summary: '10 min, Shampoo, Body wash' }`.
 * The date is read from `localDate` as written, not converted to a time zone, so it is the day the user logged.
 */
export function describeShower(shower: LoggedShower): { date: string; summary: string } {
  const [year, month, day] = shower.localDate.split('-').map(Number);
  const products = PRODUCT_LABELS.filter(({ key }) => shower[key]).map(({ label }) => label);

  return {
    date: `${MONTHS[month - 1]} ${day}, ${year}`,
    summary: [`${shower.minutes} min`, ...(products.length > 0 ? products : ['No products'])].join(', '),
  };
}
