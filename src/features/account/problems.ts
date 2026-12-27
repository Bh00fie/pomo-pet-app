import { googleWorks } from './cloud';

/** What went wrong, in words you can do something with. */
const WORDS: Record<string, string> = {
  'auth/invalid-email': 'That email address does not look right.',
  'auth/missing-email': 'Fill in your email address first.',
  'auth/missing-password': 'Fill in your password.',
  'auth/email-already-in-use': 'There is already an account with this email. Log in instead.',
  'auth/weak-password': 'Use a password of at least 8 characters.',
  'auth/invalid-credential': googleWorks
    ? 'The email or the password is not right. If you made your account with Google, use that button.'
    : 'The email or the password is not right. If you made your account with Google in the browser, press "I forgot my password" to choose one.',
  'auth/wrong-password': 'The password is not right.',
  'auth/user-not-found': 'There is no account with this email.',
  'auth/user-disabled': 'This account has been switched off.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow it for this page and try again.',
  'auth/user-mismatch': 'That is a different Google account.',
  'auth/network-request-failed': 'No internet. Try again when you are online.',
  'pomo/google-in-browser': 'You made this account with Google in the browser. Delete it there.',
  unavailable: 'No internet. Try again when you are online.',
};
/** You closed the window yourself. That is not a problem. */
const CHANGED_YOUR_MIND = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];

const codeOf = (error: unknown): string => (typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '');

/** `null` when there is nothing to say. */
export function problemIn(error: unknown): string | null {
  const code = codeOf(error);
  if (CHANGED_YOUR_MIND.includes(code)) return null;
  return WORDS[code] ?? `That did not work${code ? ` (${code})` : ''}. Try again in a moment.`;
}
