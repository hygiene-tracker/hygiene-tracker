import { apiFetch } from '@/services/api-client';
import type { AuthUser } from '@/services/auth';
import { validateDisplayName } from '@/validation/display-name';

/** What the profile screen saves with `PATCH /api/me` (`UpdateProfileRequest` in `docs/openapi.yaml`). */
export type ProfileChanges = { displayName: string; avatar: string | null };

/** Either the updated user, or a message to show under the Save button. */
export type SaveProfileResult = { ok: true; user: AuthUser } | { ok: false; message: string };

export const PROFILE_ERROR_MESSAGES = {
  network: "Can't reach the server. Check your connection and try again.",
  unknown: 'Could not save your profile. Please try again.',
} as const;

/**
 * Saves the display name and avatar (PRD-2.3, #97). Never throws.
 *
 * The display name is checked first with the same rules as the API, so an invalid one is never
 * sent. If the API rejects the change, its Problem Details `detail` is the message to show.
 */
export async function saveProfile({ displayName, avatar }: ProfileChanges): Promise<SaveProfileResult> {
  const invalid = validateDisplayName(displayName);
  if (invalid) {
    return { ok: false, message: invalid };
  }

  let response: Response;
  try {
    response = await apiFetch('/api/me', {
      method: 'PATCH',
      body: JSON.stringify({ displayName: displayName.trim(), ...(avatar ? { avatar } : {}) }),
    });
  } catch {
    return { ok: false, message: PROFILE_ERROR_MESSAGES.network };
  }

  if (response.ok) {
    return { ok: true, user: (await response.json()) as AuthUser };
  }
  const problem = (await response.json().catch(() => null)) as { detail?: string } | null;
  return { ok: false, message: problem?.detail || PROFILE_ERROR_MESSAGES.unknown };
}
