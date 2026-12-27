/** Accounts, with Firebase. It starts only when somebody opens the login screen or is logged in. */
import type { CloudTank } from './sync';

export interface AccountUser {
  uid: string;
  email: string | null;
  /** Logs in with a password, and not only with Google. */
  hasPassword: boolean;
}

export interface Cloud {
  /** Calls back with who is logged in, and again whenever that changes. */
  watch: (seen: (user: AccountUser | null) => void) => () => void;
  logIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  /** Opens Google's own window. Call it straight from a press, or the browser blocks the window. */
  withGoogle: () => Promise<void>;
  sendNewPassword: (email: string) => Promise<void>;
  logOut: () => Promise<void>;
  /** Proves again that it is you. Firebase asks for that before it deletes an account. */
  confirm: (password: string | null) => Promise<void>;
  deleteAccount: () => Promise<void>;
  load: (uid: string) => Promise<CloudTank | null>;
  save: (uid: string, tank: CloudTank) => Promise<'saved' | 'newer'>;
}

/**
 * Not on a phone yet. It needs a real build, not Expo Go. And with Google, Apple also wants "Sign in with
 * Apple" next to it (rule 4.8), so those two come together. See `docs/APP_STORE.md`.
 */
export const googleWorks: boolean = false;

let opened: Cloud | null = null;

// eslint-disable-next-line @typescript-eslint/require-await
export async function openCloud(): Promise<Cloud> {
  // Not at the top of the file: then Firebase would start with the app, for everyone.
  opened ??= (require('./firebase') as typeof import('./firebase')).connect();
  return opened;
}
