/** Logging in from a browser: the login is kept by Firebase itself, and Google opens a window of its own. */
import type { FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, reauthenticateWithPopup, signInWithPopup, type Auth, type User } from 'firebase/auth';

export const openAuth = (app: FirebaseApp): Auth => getAuth(app);
export const withGoogle = (auth: Auth): Promise<unknown> => signInWithPopup(auth, new GoogleAuthProvider());
export const confirmWithGoogle = (user: User): Promise<unknown> => reauthenticateWithPopup(user, new GoogleAuthProvider());
