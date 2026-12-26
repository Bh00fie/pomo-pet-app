/**
 * What is open on the My aquarium tab, and what its buttons do. The home screen calls this once,
 * because the tank behind the tab needs some of it too.
 *
 * Everything that moves points or animals reads the store again at the moment of the press. What
 * React last drew can be one press behind.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { getSpecies, type Fish, type SpeciesId } from '@/features/pet/model';
import { fullName } from '@/features/pet/names';
import { pickAlike } from '@/features/pet/trio';
import { thingCost } from '@/features/shop/shop';
import type { Cell } from '@/features/tank/plan';
import { getThing, type ThingId } from '@/features/tank/things';
import { squareProblem } from '@/features/tank/words';
import { selectFish, useAppStore } from '@/store';
import { groupAnimals, groupKey, type AnimalGroup } from './groups';

export type Section = 'animals' | 'shop' | 'shape';

export interface Note {
  text: string;
  canUndo: boolean;
}

const NOTE_MS = 5000;

export const points = (n: number): string => `${n} ${n === 1 ? 'point' : 'points'}`;
const shortBy = (missing: number) => `${points(missing)} short. Sell an animal to get points.`;

const inGroup = (fish: readonly Fish[], key: string) => fish.filter((f) => groupKey(f) === key);

export function useAquarium() {
  const [section, setSectionState] = useState<Section>('animals');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [settingsOpen, setSettingsState] = useState(false);
  const [placing, setPlacing] = useState<ThingId | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const fish = useAppStore(selectFish);

  // Also kept in a ref, so a second press in the same moment sees what the first one closed.
  const openRef = useRef<string | null>(null);
  const open = useCallback((key: string | null) => {
    openRef.current = key;
    setOpenKey(key);
  }, []);

  const say = useCallback((text: string, canUndo = false) => setNote({ text, canUndo }), []);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(id);
  }, [note]);

  const group: AnimalGroup | null = useMemo(() => groupAnimals(fish).find((g) => g.key === openKey) ?? null, [fish, openKey]);
  const picked = useMemo(() => group?.ids.slice(0, 3) ?? [], [group]);

  const setSection = useCallback((next: Section) => {
    setSectionState(next);
    setPlacing(null);
    setNote(null);
  }, []);

  const openGroup = useCallback(
    (key: string | null) => {
      open(key);
      setNote(null);
    },
    [open],
  );

  const setSettingsOpen = useCallback(
    (value: boolean) => {
      if (value) open(null);
      setSettingsState(value);
      setNote(null);
    },
    [open],
  );

  const close = useCallback(() => {
    open(null);
    setSettingsState(false);
    setPlacing(null);
    setNote(null);
  }, [open]);

  const sell = useCallback(() => {
    const key = openRef.current;
    if (!key) return;
    const store = useAppStore.getState();
    const all = inGroup(store.fish, key);
    // The newest healthy one. Of two born together, the later in the list.
    let one: Fish | undefined;
    for (const f of all) if (f.health === 'healthy' && (!one || f.bornAt >= one.bornAt)) one = f;
    if (!one) return;
    const result = store.sellFish(one.id);
    if (!result.ok) return;
    if (all.length === 1) open(null);
    say(`Sold for ${points(result.value)}.`, true);
  }, [open, say]);

  const undo = useCallback(() => {
    useAppStore.getState().undoSale();
    setNote(null);
  }, []);

  const merge = useCallback(() => {
    const key = openRef.current;
    if (!key) return;
    const store = useAppStore.getState();
    const all = inGroup(store.fish, key);
    const first = all.find((f) => f.health === 'healthy') ?? all[0];
    const pick = first && pickAlike(store.fish, first.id);
    if (!pick?.ready) return;
    const result = store.mergeFish(pick.ids, Date.now());
    if (!result.ok) return;
    // Closed at once, so a double press cannot merge three more.
    open(null);
    say(`Merged into one ${fullName(result.newFish)}.`);
  }, [open, say]);

  const buyOrPick = useCallback(
    (speciesId: SpeciesId) => {
      const store = useAppStore.getState();
      if (store.entitlements.unlockedSpeciesIds.includes(speciesId)) {
        store.setActiveSpecies(speciesId);
      } else {
        const result = store.buySpecies(speciesId);
        if (!result.ok) {
          if (result.reason === 'too-dear') say(shortBy(result.missing));
          return;
        }
      }
      say(`${getSpecies(speciesId).name} hatches next.`);
    },
    [say],
  );

  const startPlacing = useCallback(
    (thingId: ThingId) => {
      const { points: have, tank } = useAppStore.getState();
      const missing = thingCost(tank.spare, thingId) - have;
      if (missing > 0) return say(shortBy(missing));
      open(null);
      setNote(null);
      setPlacing(thingId);
    },
    [open, say],
  );

  const onAnimal = useCallback(
    (id: string | null) => {
      // While the floor is being changed, a tap on an animal is a miss, not a wish to see it.
      if (placing || section === 'shape') return;
      const tapped = useAppStore.getState().fish.find((f) => f.id === id);
      openGroup(tapped ? groupKey(tapped) : null);
    },
    [placing, section, openGroup],
  );

  const onSquare = useCallback(
    (cell: Cell) => {
      const store = useAppStore.getState();
      if (placing) {
        const result = store.placeThing(placing, cell);
        if (result.ok) {
          setPlacing(null);
          say(`${getThing(placing).name} added.`);
        } else if (result.reason === 'too-dear') {
          setPlacing(null);
          say(shortBy(result.missing));
        } else if (result.reason === 'already-yours') {
          say('That is already there. Tap another square.');
        }
      } else if (section === 'shape') {
        const result = store.toggleTankSquare(cell);
        if (result.ok) setNote(null);
        else say(squareProblem(result.reason));
      }
    },
    [placing, section, say],
  );

  return {
    section,
    setSection,
    group,
    openGroup,
    settingsOpen,
    setSettingsOpen,
    placing,
    setPlacing,
    note,
    undo,
    sell,
    merge,
    buyOrPick,
    startPlacing,
    edit: section === 'shape' || placing !== null,
    picked,
    onAnimal,
    onSquare,
    close,
  };
}

export type Aquarium = ReturnType<typeof useAquarium>;
