import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite';

import { FIREBASE } from '@/config/firebase';
import type { Cloud } from './cloud';
import { confirmWithGoogle, openAuth, withGoogle } from './login';
import type { CloudTank } from './sync';

/** Set by a test, to talk to a pretend Firebase on this computer. */
const test = () => (globalThis as { pomoPetTest?: { auth: string; tanksPort: number } }).pomoPetTest;

export function connect(): Cloud {
  const app = initializeApp(FIREBASE);
  const auth = openAuth(app);
  const store = getFirestore(app);
  const pretend = test();
  if (pretend) {
    connectAuthEmulator(auth, pretend.auth, { disableWarnings: true });
    connectFirestoreEmulator(store, '127.0.0.1', pretend.tanksPort);
  }
  auth.useDeviceLanguage();
  const tankOf = (uid: string) => doc(store, 'tanks', uid);
  const me = () => {
    if (!auth.currentUser) throw new Error('Not logged in');
    return auth.currentUser;
  };

  return {
    watch: (seen) =>
      onAuthStateChanged(auth, (user) =>
        seen(user && { uid: user.uid, email: user.email, hasPassword: user.providerData.some((p) => p.providerId === EmailAuthProvider.PROVIDER_ID) }),
      ),
    logIn: async (email, password) => void (await signInWithEmailAndPassword(auth, email, password)),
    signUp: async (email, password) => void (await createUserWithEmailAndPassword(auth, email, password)),
    withGoogle: async () => void (await withGoogle(auth)),
    sendNewPassword: (email) => sendPasswordResetEmail(auth, email),
    logOut: () => signOut(auth),
    confirm: async (password) => {
      const user = me();
      if (password !== null) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password));
      else await confirmWithGoogle(user);
    },
    deleteAccount: async () => {
      const user = me();
      await deleteDoc(tankOf(user.uid));
      await deleteUser(user);
    },
    load: async (uid) => {
      const found = await getDoc(tankOf(uid));
      return found.exists() ? (found.data() as CloudTank) : null;
    },
    save: (uid, tank) =>
      runTransaction(store, async (transaction) => {
        const found = await transaction.get(tankOf(uid));
        const rev = found.exists() ? (found.data() as CloudTank).rev : 0;
        if (tank.rev !== rev + 1) return 'newer' as const;
        transaction.set(tankOf(uid), { ...tank, savedAt: serverTimestamp() });
        return 'saved' as const;
      }),
  };
}
