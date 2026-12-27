/**
 * Where accounts live. These are not secrets: every visitor's browser gets them, that is how Firebase
 * works. What protects the tanks are the rules in `firestore.rules`.
 */
export const FIREBASE = {
  apiKey: 'AIzaSyD6Cd0lMy7oVMpSMatvugPwRXxm3gArTd4',
  authDomain: 'pomo-pet-fcc85.firebaseapp.com',
  projectId: 'pomo-pet-fcc85',
  appId: '1:374384907685:web:7c83be4da78c5000f3044c',
} as const;
