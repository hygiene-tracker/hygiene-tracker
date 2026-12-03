import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { apiFetch } from '@/services/api-client';
import type { AuthUser } from '@/services/auth';
import { PROFILE_ERROR_MESSAGES, saveProfile } from '@/services/profile';

jest.mock('@/services/api-client', () => ({ apiFetch: jest.fn() }));
const mockApiFetch = jest.mocked(apiFetch);

const savedUser: AuthUser = {
  id: 4,
  email: 'hugo@example.com',
  displayName: 'Fresh Start',
  avatar: 'avatar-3',
  role: 'USER',
  createdAt: '2026-11-01T00:00:00Z',
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
  mockApiFetch.mockReset();
});

describe('saveProfile', () => {
  // #97 criterion 1: saving a display name and avatar returns the updated user for the screen to show.
  it('sends the trimmed display name and avatar and returns the updated user', async () => {
    mockApiFetch.mockResolvedValue(jsonResponse(200, savedUser));

    const result = await saveProfile({ displayName: '  Fresh Start  ', avatar: 'avatar-3' });

    expect(result).toEqual({ ok: true, user: savedUser });
    expect(mockApiFetch).toHaveBeenCalledWith('/api/me', {
      method: 'PATCH',
      body: JSON.stringify({ displayName: 'Fresh Start', avatar: 'avatar-3' }),
    });
  });

  it('leaves the avatar out when none is chosen, so the API keeps the current one', async () => {
    mockApiFetch.mockResolvedValue(jsonResponse(200, savedUser));

    await saveProfile({ displayName: 'Fresh Start', avatar: null });

    expect(mockApiFetch.mock.calls[0][1]?.body).toBe(JSON.stringify({ displayName: 'Fresh Start' }));
  });

  // #97 criterion 2: an empty display name shows "Display name is required" and nothing is sent.
  it.each(['', '   '])('rejects the display name %j without calling the API', async (displayName) => {
    const result = await saveProfile({ displayName, avatar: 'avatar-1' });

    expect(result).toEqual({ ok: false, message: 'Display name is required' });
    expect(mockApiFetch).not.toHaveBeenCalled();
  });

  // #97 criterion 3: when the API rejects the change, the screen shows its error message.
  it("returns the API's error message when it rejects the change", async () => {
    mockApiFetch.mockResolvedValue(
      jsonResponse(400, { status: 400, detail: 'Avatar must be one of the preset avatars' })
    );

    const result = await saveProfile({ displayName: 'Fresh Start', avatar: 'avatar-9' });

    expect(result).toEqual({ ok: false, message: 'Avatar must be one of the preset avatars' });
  });

  it('falls back to a generic message when the error has no detail', async () => {
    mockApiFetch.mockResolvedValue(new Response('oops', { status: 500 }));

    const result = await saveProfile({ displayName: 'Fresh Start', avatar: null });

    expect(result).toEqual({ ok: false, message: PROFILE_ERROR_MESSAGES.unknown });
  });

  it('returns a connection message when the request fails', async () => {
    mockApiFetch.mockRejectedValue(new TypeError('Network request failed'));

    const result = await saveProfile({ displayName: 'Fresh Start', avatar: null });

    expect(result).toEqual({ ok: false, message: PROFILE_ERROR_MESSAGES.network });
  });
});
