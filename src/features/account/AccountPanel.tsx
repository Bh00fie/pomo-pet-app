import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, spacing } from '@/theme';
import { Button, Card, Field, IconButton, Text } from '@/ui';
import { connect, deleteAccount, logOut, useAccountStore } from './engine';
import { googleWorks, type Cloud } from './cloud';
import { problemIn } from './problems';

const MIN_PASSWORD = 8;

const STATE = {
  saving: 'Saving…',
  saved: 'Your tank is saved.',
  offline: 'Not saved yet. It tries again by itself when there is internet.',
  'old-app': 'Another device has a newer version. Refresh this page, then it saves again.',
} as const;

/** Logging in, and your account once you are. It goes in a sheet, from Settings and from the welcome screen. */
export function AccountPanel({ startsNew = false, onClose, onLoggedIn }: { startsNew?: boolean; onClose: () => void; onLoggedIn?: () => void }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const user = useAccountStore((s) => s.user);
  const [cloud, setCloud] = useState<Cloud | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isNew, setIsNew] = useState(startsNew);

  // Fetched as soon as the sheet is open. Google's window has to open at the press itself, or the browser blocks it.
  useEffect(() => {
    let here = true;
    connect().then((c) => here && setCloud(c), () => here && setMessage('This needs internet. Close this and try again when you are online.'));
    return () => { here = false; };
  }, []);

  useEffect(() => {
    if (user) onLoggedIn?.();
    // Only the moment you log in counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  /** One thing at a time, and what goes wrong is said in words. */
  const run = async (work: () => Promise<string | void>) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const said = await work();
      if (said) setMessage(said);
    } catch (error) {
      setMessage(problemIn(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <View style={styles.top}>
        <Text variant="title" accessibilityRole="header" style={styles.title}>
          {user ? 'Your account' : isNew ? 'Make an account' : 'Log in'}
        </Text>
        <IconButton name="close" label="Close" onPress={onClose} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        {user ? <LoggedIn run={run} busy={busy} message={message} /> : <LogIn cloud={cloud} run={run} busy={busy} message={message} isNew={isNew} setIsNew={setIsNew} />}
      </ScrollView>
    </>
  );
}

type Run = (work: () => Promise<string | void>) => Promise<void>;
interface Part {
  run: Run;
  busy: boolean;
  /** What went wrong, or what to do next. It stands right above the button you press. */
  message: string | null;
}

function Message({ children }: { children: string | null }) {
  const styles = useStyles();
  if (!children) return null;
  return (
    <Text variant="label" accessibilityLiveRegion="polite" style={styles.message}>
      {children}
    </Text>
  );
}

/** Something you rarely need, so it does not look like the main button. */
function Link({ label, onPress, danger = false, disabled = false }: { label: string; onPress: () => void; danger?: boolean; disabled?: boolean }) {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <Text variant="label" style={[styles.linkText, danger && styles.message]}>
        {label}
      </Text>
    </Pressable>
  );
}

function LogIn({ cloud, run, busy, message, isNew, setIsNew }: Part & { cloud: Cloud | null; isNew: boolean; setIsNew: (isNew: boolean) => void }) {
  const styles = useStyles();
  const expired = useAccountStore((s) => s.expired);
  const [email, setEmail] = useState(expired?.includes('@') ? expired : '');
  const [password, setPassword] = useState('');
  const wait = busy || !cloud;

  const withEmail = () =>
    run(async () => {
      if (!email.trim()) return 'Fill in your email address.';
      if (isNew && password.length < MIN_PASSWORD) return `Use a password of at least ${MIN_PASSWORD} characters.`;
      await (isNew ? cloud!.signUp(email.trim(), password) : cloud!.logIn(email.trim(), password));
    });

  return (
    <>
      <Text color="inkSoft">
        {expired
          ? `You were logged out. Log in again as ${expired}, and what you did in the meantime is saved too.`
          : 'Go on with the same tank on another device. The animals you already have here come along.'}
      </Text>
      {googleWorks && (
        <>
          <Button label="Continue with Google" variant="quiet" disabled={wait} onPress={() => void run(() => cloud!.withGoogle())} />
          <Text color="inkSoft" style={styles.or}>
            or with your email
          </Text>
        </>
      )}
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" textContentType="username" />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={isNew ? 'new-password' : 'current-password'}
        textContentType={isNew ? 'newPassword' : 'password'}
        onSubmitEditing={() => !wait && void withEmail()}
      />
      {isNew && <Text color="inkSoft">{`At least ${MIN_PASSWORD} characters, and one you use nowhere else. Accounts are for people of 13 and older.`}</Text>}
      <Message>{message}</Message>
      <Button label={isNew ? 'Make my account' : 'Log in'} disabled={wait} onPress={() => void withEmail()} />
      <Link label={isNew ? 'I already have an account' : 'I am new here, make an account'} onPress={() => { setIsNew(!isNew); void run(async () => {}); }} />
      {!isNew && (
        <Link
          label="I forgot my password"
          disabled={wait}
          onPress={() =>
            void run(async () => {
              if (!email.trim()) return 'Fill in your email address first.';
              await cloud!.sendNewPassword(email.trim());
              return 'If there is an account with this email, you get a message to choose a new password. Look in your spam too.';
            })
          }
        />
      )}
      <Text variant="small" color="inkSoft">
        Google keeps the login, in the United States. Your tank is kept in London. Other players cannot see either.
      </Text>
    </>
  );
}

function LoggedIn({ run, busy, message }: Part) {
  const styles = useStyles();
  const user = useAccountStore((s) => s.user)!;
  const state = useAccountStore((s) => s.state);
  const [asking, setAsking] = useState<'no' | 'log out' | 'delete'>('no');
  const [password, setPassword] = useState('');

  return (
    <>
      <Card style={styles.card}>
        <Text variant="heading" numberOfLines={1} adjustsFontSizeToFit>
          {user.email ?? 'Logged in'}
        </Text>
        <Text color="inkSoft">{STATE[state]}</Text>
      </Card>

      {asking === 'log out' ? (
        <Card style={styles.card}>
          <Text variant="heading">Not everything is saved</Text>
          <Text color="inkSoft">Some of what you did here did not reach your account yet. If you log out now, you lose it.</Text>
          <Button small label="Stay logged in" onPress={() => setAsking('no')} />
          <Button small variant="danger" label="Log out anyway" disabled={busy} onPress={() => void run(async () => void (await logOut({ anyway: true })))} />
        </Card>
      ) : asking === 'delete' ? (
        <Card style={styles.card}>
          <Text variant="heading">Delete your account?</Text>
          <Text color="inkSoft">This deletes your login and the tank saved in it. You cannot undo it. The tank on this device stays.</Text>
          {user.hasPassword && <Field label="Your password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />}
          <Message>{message}</Message>
          <Button small label="Keep my account" onPress={() => setAsking('no')} />
          <Button small variant="danger" label="Delete my account" disabled={busy} onPress={() => void run(() => deleteAccount(user.hasPassword ? password : null))} />
        </Card>
      ) : (
        <>
          <Text color="inkSoft">Log in on another device and your tank is there. If you log out here, this device starts with an empty tank.</Text>
          <Button
            small
            variant="quiet"
            label="Log out"
            disabled={busy}
            onPress={() =>
              void run(async () => {
                if ((await logOut()) === 'not-saved') setAsking('log out');
              })
            }
          />
          <Message>{message}</Message>
          <Link danger label="Delete my account" onPress={() => setAsking('delete')} />
        </>
      )}
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  title: { flexShrink: 1 },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md },
  card: { backgroundColor: colors.panelRaised },
  or: { textAlign: 'center' },
  message: { color: colors.danger },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { textDecorationLine: 'underline', textAlign: 'center' },
  pressed: { opacity: 0.6 },
}));
