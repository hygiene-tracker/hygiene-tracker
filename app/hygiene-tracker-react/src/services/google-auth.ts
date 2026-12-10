import type { AuthResponse } from '@/services/auth';

export type { AuthResponse, AuthUser } from '@/services/auth';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://hygiene-tracker.onrender.com';

/**
 * Android sign-in: sends the Google ID token from the native sign-in to `POST /api/auth/google`,
 * which verifies it and returns the API's own JWT.
 *
 * @param idToken the ID token from Google's native sign-in
 * @returns the API's sign-in response
 * @throws Error with the API's message, e.g. "This email is registered with GitHub" (409)
 */
export async function signInWithGoogle(idToken: string): Promise<AuthResponse> {
  const response = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  const body = (await response.json().catch(() => ({}))) as AuthResponse | ProblemResponse;

  if (!response.ok) {
    throw new Error('detail' in body && body.detail ? body.detail : `API request failed (${response.status})`);
  }

  if (!isAuthResponse(body)) {
    throw new Error('The API returned an unexpected Google auth response');
  }

  return body;
}

/**
 * Web sign-in: sends the authorization code and PKCE verifier to `POST /api/auth/google`, which
 * exchanges them with Google (the client secret stays on the API) and returns the API's own JWT.
 *
 * @param code         the authorization code from Google's redirect
 * @param codeVerifier the PKCE verifier that matches the code challenge sent to Google
 * @param redirectUri  the redirect URI used for the sign-in, which Google checks again
 * @returns the API's sign-in response
 * @throws Error with the API's message, e.g. "This email is registered with GitHub" (409)
 */
export async function exchangeGoogleCode(
  code: string,
  codeVerifier: string,
  redirectUri: string,
): Promise<AuthResponse> {
  const response = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, codeVerifier, redirectUri }),
  });

  const body = (await response.json().catch(() => ({}))) as AuthResponse | ProblemResponse;
  if (!response.ok) {
    throw new Error('detail' in body && body.detail ? body.detail : `API request failed (${response.status})`);
  }
  if (!isAuthResponse(body)) {
    throw new Error('The API returned an unexpected Google auth response');
  }
  return body;
}

type ProblemResponse = {
  detail?: string;
};

function isAuthResponse(body: AuthResponse | ProblemResponse): body is AuthResponse {
  return (
    'token' in body &&
    typeof body.token === 'string' &&
    body.tokenType === 'Bearer' &&
    typeof body.expiresIn === 'number' &&
    Boolean(body.user)
  );
}
