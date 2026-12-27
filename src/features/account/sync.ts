/**
 * One exchange between this device and the account. `join.ts` says how two tanks become one, this says
 * when each side may believe the other, so nothing is counted twice when the internet drops halfway.
 *
 * The danger is a save that did arrive while its answer did not. The device would do its changes again
 * and you would get your points twice. So every exchange has an id:
 *
 * 1. Before sending, the device writes down what it is about to send, under that id (`pending`).
 * 2. The account keeps the last id of every device (`pushes`), so next time the device sees whether it arrived.
 * 3. The tank and the id go into the app's state in one write (`synced`), so after a crash it also sees
 *    whether the new tank was already put in place.
 *
 * No React and no Firebase in here. `useAccount.ts` gives it the real things, the tests give it pretend ones.
 */
import { asText, EMPTY_TANK, isSame, joinTanks, type AccountTank } from './join';

/** The record of one account, as it is saved online. */
export interface CloudTank {
  /** Which version of the app's saved shape `state` has. */
  v: number;
  /** Goes up by one with every save. */
  rev: number;
  state: string;
  /** The last exchange of every device. */
  pushes: Record<string, string>;
}

interface Exchange {
  id: string;
  /** What the account is, once this has arrived. */
  sent: AccountTank;
  /** What this device had when it began. */
  from: AccountTank;
}
interface Agreed {
  /** The exchange after which both sides had `tank`. */
  id: string;
  tank: AccountTank;
}
/** What a device remembers about its account, next to the tank itself. */
export interface Memory {
  uid: string;
  email: string | null;
  device: string;
  agreed: Agreed | null;
  /** The one before, for a tab that is one exchange behind. */
  before: Agreed | null;
  /** Sent, but nobody said whether they arrived. Even a dropped one can still arrive late. */
  pending: Exchange[];
}

export interface SyncParts {
  uid: string;
  email: string | null;
  version: number;
  load: () => Promise<CloudTank | null>;
  /** `newer` when another device was first. Throws without internet, and then it may still have arrived. */
  save: (tank: CloudTank) => Promise<'saved' | 'newer'>;
  read: () => Promise<Memory | null>;
  write: (memory: Memory) => Promise<void>;
  tank: () => { tank: AccountTank; synced: string | null };
  /** Puts a tank and the id of its exchange into the app, in one write. */
  put: (tank: AccountTank, synced: string | null) => void;
  /** Brings a tank from an older version up to date. */
  upgrade: (state: unknown, fromVersion: number) => AccountTank;
  newId: () => string;
}

/** `gone`: the account was deleted on another device. Then nothing may be saved there again. */
export type SyncResult = 'saved' | 'old-app' | 'gone';

const MAX_DEVICES = 30;
const MAX_TRIES = 6;
const MAX_PENDING = 4;

export const newMemory = (uid: string, email: string | null, device: string): Memory => ({ uid, email, device, agreed: null, before: null, pending: [] });

/** Ids begin with the time, so the smallest one belongs to the device that was away the longest. */
function remember(pushes: Record<string, string>, device: string, id: string): Record<string, string> {
  const { [device]: _old, ...others } = pushes;
  const latest = Object.entries(others).sort(([, a], [, b]) => (a < b ? 1 : -1)).slice(0, MAX_DEVICES - 1);
  return Object.fromEntries([...latest, [device, id]]);
}

export async function syncOnce(parts: SyncParts): Promise<SyncResult> {
  for (let tries = 0; tries < MAX_TRIES; tries += 1) {
    const found = await parts.load();
    if (found && found.v > parts.version) return 'old-app';

    let memory = await parts.read();
    if (!memory || memory.uid !== parts.uid) {
      // This device belongs to somebody else's account. Their tank is safe there, so make room. Only an
      // account that has nothing yet gets what is here.
      if (memory && found) parts.put(EMPTY_TANK, null);
      memory = newMemory(parts.uid, parts.email, memory?.device ?? parts.newId());
      await parts.write(memory);
    }
    const { device } = memory;

    const finish = async (done: Exchange): Promise<void> => {
      if (parts.tank().synced !== done.id) parts.put(joinTanks(done.from, parts.tank().tank, done.sent), done.id);
      memory = { ...memory!, agreed: { id: done.id, tank: done.sent }, before: memory!.agreed, pending: [] };
      await parts.write(memory);
    };

    if (!found && memory.agreed) return 'gone';

    const arrived = memory.pending.find(({ id }) => id === found?.pushes[device] || id === parts.tank().synced);
    if (arrived) await finish(arrived);

    const there = found ? parts.upgrade(JSON.parse(found.state), found.v) : EMPTY_TANK;
    const { tank: here, synced } = parts.tank();
    const id = parts.newId();
    const base = baseOf(memory, synced);
    if (base === 'lost') {
      parts.put(there, id);
      await parts.write({ ...memory, agreed: { id, tank: there }, before: null, pending: [] });
      return 'saved';
    }

    const next = joinTanks(base, here, there);
    const exchange: Exchange = { id, sent: next, from: here };
    const start = () => parts.write((memory = { ...memory!, pending: [...memory!.pending, exchange].slice(-MAX_PENDING) }));
    if (found && isSame(next, there)) {
      // Nothing to send. Only take what is new there.
      if (!isSame(here, there) || !memory.agreed || !isSame(memory.agreed.tank, there)) {
        await start();
        await finish(exchange);
      }
      return 'saved';
    }

    await start();
    const answer = await parts.save({ v: parts.version, rev: (found?.rev ?? 0) + 1, state: asText(next), pushes: remember(found?.pushes ?? {}, device, id) });
    if (answer === 'saved') {
      await finish(exchange);
      return 'saved';
    }
    // Another device was first, or this one was and never heard it. The next round finds out.
  }
  throw new Error('Too busy');
}

/**
 * What both sides last agreed on, for the tank this device has right now. `null` the first time.
 *
 * A tab that was open all along can be one exchange behind another tab, hence `before`. If neither fits,
 * nobody can say what is new here, and then the account is right.
 */
function baseOf({ agreed, before }: Memory, synced: string | null): AccountTank | null | 'lost' {
  if (!agreed) return null;
  if (agreed.id === synced) return agreed.tank;
  if (before && before.id === synced) return before.tank;
  return 'lost';
}
