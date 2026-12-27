/** Two devices and a pretend account, with an internet that drops at the worst moments. */
import type { Fish } from '@/features/pet/model';
import { EMPTY_TANK, toAccount, type AccountTank } from '../join';
import { syncOnce, type CloudTank, type Memory, type SyncParts } from '../sync';

const VERSION = 8;
const fish = (id: string, bornAt = 1): Fish => ({ id, speciesId: 'coral-tetra', stage: 'fry', health: 'healthy', bornAt }) as Fish;

let clock = 0;
const nextId = () => `${(1000 + (clock += 1)).toString()}-id`;

class Account {
  record: CloudTank | null = null;
  /** What goes wrong with the next save. */
  trouble: 'none' | 'never arrives' | 'answer is lost' = 'none';
  late: (() => void) | null = null;
  beforeSave: (() => void) | null = null;
  store(tank: CloudTank): 'saved' | 'newer' {
    if (tank.rev !== (this.record?.rev ?? 0) + 1) return 'newer';
    this.record = JSON.parse(JSON.stringify(tank)) as CloudTank;
    return 'saved';
  }
}

class Device {
  tank: AccountTank = EMPTY_TANK;
  synced: string | null = null;
  memory: Memory | null = null;
  /** The device stops working when this many more writes have been done. */
  diesAfter = Infinity;
  constructor(readonly account: Account, public uid = 'me') {}

  private step() {
    if (this.diesAfter <= 0) throw new Error('Died');
    this.diesAfter -= 1;
  }
  parts(): SyncParts {
    const { account } = this;
    return {
      uid: this.uid,
      email: null,
      version: VERSION,
      load: async () => (account.record ? (JSON.parse(JSON.stringify(account.record)) as CloudTank) : null),
      save: async (tank) => {
        const before = account.beforeSave;
        account.beforeSave = null;
        before?.();
        const { trouble } = account;
        account.trouble = 'none';
        if (trouble === 'never arrives') {
          account.late = () => account.store(tank);
          throw new Error('No internet');
        }
        const answer = account.store(tank);
        if (trouble === 'answer is lost') throw new Error('No internet');
        return answer;
      },
      read: async () => (this.memory ? (JSON.parse(JSON.stringify(this.memory)) as Memory) : null),
      write: async (memory) => { this.step(); this.memory = JSON.parse(JSON.stringify(memory)) as Memory; },
      tank: () => ({ tank: toAccount(this.tank), synced: this.synced }),
      put: (tank, synced) => { this.step(); this.tank = tank; this.synced = synced; },
      upgrade: (state) => state as AccountTank,
      newId: nextId,
    };
  }
  sync() { return syncOnce(this.parts()); }
  hatch(id: string) { this.tank = { ...this.tank, fish: [...this.tank.fish, fish(id, (clock += 1))], earned: this.tank.earned + 1 }; }
  sell() { const [sold, ...rest] = this.tank.fish; if (sold) this.tank = { ...this.tank, fish: rest, points: this.tank.points + 1 }; }
  ids() { return this.tank.fish.map((f) => f.id).sort(); }
}

it('brings the tank to a second device, and changes back to the first', async () => {
  const account = new Account();
  const [phone, laptop] = [new Device(account), new Device(account)];
  phone.hatch('a');
  await phone.sync();
  await laptop.sync();
  expect(laptop.ids()).toEqual(['a']);
  laptop.sell();
  await laptop.sync();
  await phone.sync();
  expect(phone.ids()).toEqual([]);
  expect(phone.tank.points).toBe(1);
  expect(phone.tank).toEqual(laptop.tank);
});

it('saves nothing when nothing changed', async () => {
  const phone = new Device(new Account());
  phone.hatch('a');
  await phone.sync();
  await phone.sync();
  expect(phone.account.record!.rev).toBe(1);
});

it.each(['answer is lost', 'never arrives'] as const)('counts nothing twice when the %s', async (trouble) => {
  const account = new Account();
  const [phone, laptop] = [new Device(account), new Device(account)];
  phone.hatch('a');
  await phone.sync();
  phone.sell();
  account.trouble = trouble;
  await expect(phone.sync()).rejects.toThrow('No internet');
  phone.hatch('b'); // life goes on
  await laptop.sync(); // and somebody else saves in between
  laptop.hatch('c');
  await laptop.sync();
  await phone.sync();
  await laptop.sync();
  expect(phone.tank).toMatchObject({ points: 1, earned: 3 });
  expect(phone.ids()).toEqual(['b', 'c']);
  expect(laptop.tank).toEqual(phone.tank);
});

it('knows a save that arrives after the device gave up on it', async () => {
  const account = new Account();
  const phone = new Device(account);
  phone.hatch('a');
  await phone.sync();
  phone.sell();
  account.trouble = 'never arrives';
  await expect(phone.sync()).rejects.toThrow();
  // It arrives after the next round has already looked, and just before that one saves.
  const late = account.late!;
  account.beforeSave = late;
  await phone.sync();
  expect(phone.tank.points).toBe(1);
  expect(JSON.parse(account.record!.state)).toMatchObject({ points: 1, fish: [] });
});

it('joins again when another device was first', async () => {
  const account = new Account();
  const [phone, laptop] = [new Device(account), new Device(account)];
  await phone.sync();
  await laptop.sync();
  phone.hatch('a');
  laptop.hatch('b');
  const theirs = laptop.parts();
  let turn: Promise<unknown> = Promise.resolve();
  account.beforeSave = () => { turn = syncOnce(theirs); };
  await phone.sync();
  await turn;
  await phone.sync();
  await laptop.sync();
  expect(phone.ids()).toEqual(['a', 'b']);
  expect(laptop.ids()).toEqual(['a', 'b']);
});

it('refuses a tank from a newer version of the app', async () => {
  const phone = new Device(new Account());
  phone.account.record = { v: VERSION + 1, rev: 3, state: '{"new":true}', pushes: {} };
  phone.hatch('a');
  expect(await phone.sync()).toBe('old-app');
  expect(phone.ids()).toEqual(['a']);
  expect(phone.account.record.rev).toBe(3);
});

describe('another account on the same device', () => {
  it('shows only the tank of that account', async () => {
    const [mine, hers] = [new Account(), new Account()];
    const other = new Device(hers, 'her');
    other.hatch('hers');
    await other.sync();
    const phone = new Device(mine);
    phone.hatch('mine');
    await phone.sync();
    const same = Object.assign(new Device(hers, 'her'), { tank: phone.tank, synced: phone.synced, memory: phone.memory });
    await same.sync();
    expect(same.ids()).toEqual(['hers']);
    expect(JSON.parse(hers.record!.state).fish).toHaveLength(1);
  });

  it('takes the tank along to an account that is still empty', async () => {
    const phone = new Device(new Account());
    phone.hatch('mine');
    await phone.sync();
    const same = Object.assign(new Device(new Account(), 'new'), { tank: phone.tank, synced: phone.synced, memory: phone.memory });
    await same.sync();
    expect(same.ids()).toEqual(['mine']);
    expect(same.tank.earned).toBe(1);
  });
});

it('saves nothing in an account that was deleted on another device, and keeps the tank here', async () => {
  const phone = new Device(new Account());
  phone.hatch('a');
  await phone.sync();
  phone.account.record = null;
  phone.hatch('b');
  expect(await phone.sync()).toBe('gone');
  expect(phone.ids()).toEqual(['a', 'b']);
  expect(phone.account.record).toBeNull();
});

it('a tab that is one exchange behind undoes nothing', async () => {
  const account = new Account();
  const phone = new Device(account);
  phone.hatch('a');
  await phone.sync();
  const old = { tank: phone.tank, synced: phone.synced };
  phone.hatch('b');
  await phone.sync();
  Object.assign(phone, old); // the old tab saved over it
  phone.hatch('c');
  await phone.sync();
  expect(phone.ids()).toEqual(['a', 'b', 'c']);
  expect(phone.tank.earned).toBe(3);
});

/**
 * Three devices do a few hundred things while the internet drops, answers get lost, saves arrive late and
 * the device dies halfway. At the end nothing is lost and nothing is counted twice.
 */
it.each([1, 2, 3, 4, 5, 6, 7, 8])('survives a bad day, number %i', async (seed) => {
  let r = seed * 7919;
  const random = () => ((r = (r * 1103515245 + 12345) % 2147483648) / 2147483648);
  const account = new Account();
  const devices = [new Device(account), new Device(account), new Device(account)];
  let hatched = 0;
  const sold = new Set<string>();
  let doubles = 0;
  let accidents = 0;

  for (let i = 0; i < 400; i += 1) {
    const d = devices[Math.floor(random() * 3)]!;
    const what = random();
    if (what < 0.3) d.hatch(`f${(hatched += 1)}`);
    else if (what < 0.45) {
      const first = d.tank.fish[0];
      if (first) {
        if (sold.has(first.id)) doubles += 1; // two devices sold the same animal before they met
        sold.add(first.id);
      }
      d.sell();
    } else {
      const bad = random();
      if (bad < 0.15) account.trouble = 'never arrives';
      else if (bad < 0.3) account.trouble = 'answer is lost';
      else if (bad < 0.45) d.diesAfter = Math.floor(random() * 4);
      if (account.late && random() < 0.3) account.beforeSave = account.late;
      await d.sync().catch(() => { accidents += 1; });
      d.diesAfter = Infinity;
      account.trouble = 'none';
      account.beforeSave = null;
    }
  }
  for (let round = 0; round < 3; round += 1) for (const d of devices) await d.sync();

  expect(accidents).toBeGreaterThan(20);
  for (const d of devices) expect(d.tank).toEqual(devices[0]!.tank);
  expect(devices[0]!.tank.earned).toBe(hatched);
  expect(devices[0]!.tank.points).toBe(sold.size + doubles);
  expect(devices[0]!.tank.fish).toHaveLength(hatched - sold.size);
});
