/**
 * What is different about logging in on a phone: the login is kept in the app's own storage, or you would
 * have to log in every time you open the app. And there is no Google yet, see `googleWorks` in `cloud.ts`.
 *
 * Import this only from `firebase.ts`. It brings all of Firebase with it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FirebaseApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import type { Auth, Persistence, User } from 'firebase/auth';

export function openAuth(app: FirebaseApp): Auth {
  // Only in the build for phones, so the types do not know it.
  const { getReactNativePersistence } = firebaseAuth as unknown as { getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence };
  return firebaseAuth.initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}

export const withGoogle = (_auth: Auth): Promise<unknown> => Promise.reject(new Error('Not on a phone yet'));
export const confirmWithGoogle = (_user: User): Promise<unknown> => Promise.reject(Object.assign(new Error(), { code: 'pomo/google-in-browser' }));
