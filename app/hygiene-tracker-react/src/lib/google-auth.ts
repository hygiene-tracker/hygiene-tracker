import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();

/**
 * Sets up native Google sign-in on Android (and iOS) at app start. Web signs in with an
 * Authorization Code + PKCE flow instead, so this does nothing there. The web client ID is the
 * audience of the ID token the API verifies.
 */
export function configureGoogleAuth() {
  if (Platform.OS === 'web') {
    return;
  }

  if (!webClientId) {
    console.warn(
      '[GoogleAuth] EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not set. Add the Google OAuth web client ID before using Google sign-in.',
    );
    GoogleSignin.configure({
      scopes: ['profile', 'email'],
    });
    return;
  }

  GoogleSignin.configure({
    webClientId,
    offlineAccess: true,
    scopes: ['profile', 'email'],
  });
}

/** The native Google sign-in module, configured by {@link configureGoogleAuth}. */
export { GoogleSignin };
