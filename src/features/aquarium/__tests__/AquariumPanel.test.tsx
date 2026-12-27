/**
 * The My aquarium tab, as the user presses it. Taps on the tank are calls to the hook, the way the
 * home screen passes them on.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('@/features/tank/ThingPicture', () => ({ __esModule: true, ThingPicture: () => null }));

import type { Fish, Stage } from '@/features/pet/model';
import { useAppStore } from '@/store';
import { AquariumPanel } from '../AquariumPanel';
import { useAquarium, type Aquarium } from '../useAquarium';

let aquarium: Aquarium;
function App() {
  aquarium = useAquarium();
  return <AquariumPanel aquarium={aquarium} bottom={80} />;
}

const animal = (id: string, speciesId = 'clownfish', stage: Stage = 'fry', health: Fish['health'] = 'healthy', bornAt = 1): Fish => ({ id, speciesId, stage, bornAt, health });
const store = () => useAppStore.getState();
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const run = (what: () => void) => act(async () => what());

beforeEach(() => {
  jest.useFakeTimers();
  store().resetAll();
  useAppStore.setState({ hydrated: true });
});
afterEach(() => jest.useRealTimers());

it('says what to do when there are no animals', async () => {
  await render(<App />);
  expect(screen.getByText('No animals yet. Finish a session and open the egg.')).toBeTruthy();
});

describe('selling', () => {
  it('sells the newest healthy one, and Undo brings it back', async () => {
    useAppStore.setState({ fish: [animal('old', 'reef-shark'), animal('new', 'reef-shark', 'fry', 'healthy', 2), animal('ill', 'reef-shark', 'fry', 'sick', 3)] });
    await render(<App />);
    await press('3 Reef Shark Fry, 1 unwell');
    expect(aquarium.picked).toEqual(['old', 'new', 'ill']);
    await press('Sell one for 10');
    expect(store().fish.map((f) => f.id)).toEqual(['old', 'ill']);
    expect(store().points).toBe(10);
    expect(screen.getByText('Sold for 10 points.')).toBeTruthy();

    await press('Undo');
    expect(store().fish).toHaveLength(3);
    expect(store().points).toBe(0);
    expect(screen.queryByText('Sold for 10 points.')).toBeNull();
  });

  it('sells one for each press, and never more than you have', async () => {
    useAppStore.setState({ fish: [animal('a'), animal('b')] });
    await render(<App />);
    await press('2 Clownfish Fry');
    const { sell } = aquarium;
    // All three in one go, before React draws again.
    await run(() => {
      sell();
    });
    expect(store().fish).toHaveLength(1);
    await run(() => {
      sell();
      sell();
    });
    expect(store().fish).toHaveLength(0);
    expect(store().points).toBe(2);
    expect(aquarium.group).toBeNull();
  });

  it('does not sell an unwell animal', async () => {
    useAppStore.setState({ fish: [animal('a', 'clownfish', 'fry', 'sick')] });
    await render(<App />);
    expect(screen.getByText('Unwell')).toBeTruthy();
    await press('1 Clownfish Fry, 1 unwell');
    expect(screen.getByText('It is unwell. Finish a session and it gets better.')).toBeTruthy();
    expect(screen.queryByText(/Sell one/)).toBeNull();
    await run(() => aquarium.sell());
    expect(store().fish).toHaveLength(1);
  });

  it('takes the note away after five seconds', async () => {
    useAppStore.setState({ fish: [animal('a')] });
    await render(<App />);
    await press('1 Clownfish Fry');
    await press('Sell one for 1');
    expect(screen.getByText('Sold for 1 point.')).toBeTruthy();
    await run(() => jest.advanceTimersByTime(5000));
    expect(screen.queryByText('Sold for 1 point.')).toBeNull();
  });
});

it('merges three, once even when pressed twice', async () => {
  useAppStore.setState({ fish: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => animal(id)) });
  await render(<App />);
  await press('6 Clownfish Fry');
  expect(screen.getByText('Fry. You have 6. Three make one Juvenile.')).toBeTruthy();
  const { merge } = aquarium;
  await run(() => {
    merge();
    merge();
  });
  expect(store().fish.map((f) => f.stage)).toEqual(['fry', 'fry', 'fry', 'juvenile']);
  expect(screen.getByText('Merged into one Clownfish Juvenile.')).toBeTruthy();
});

it('opens and closes the sheet from a tap on the tank', async () => {
  useAppStore.setState({ fish: [animal('a'), animal('b')] });
  await render(<App />);
  await run(() => aquarium.onAnimal('b'));
  expect(screen.getByText('Fry. You have 2. 1 more and they can merge.')).toBeTruthy();
  await run(() => aquarium.onAnimal(null));
  expect(screen.queryByText(/You have 2/)).toBeNull();
});

describe('the shop', () => {
  it('says how many points are missing', async () => {
    useAppStore.setState({ points: 4 });
    await render(<App />);
    await press('Show: Shop');
    await press('Buy Staghorn coral for 5 points');
    expect(screen.getByText('1 point short. Sell an animal to get points.')).toBeTruthy();
    expect(aquarium.placing).toBeNull();
    await press('Buy Ocean Whale for 120 points');
    expect(screen.getByText('116 points short. Sell an animal to get points.')).toBeTruthy();
    expect(store().points).toBe(4);
  });

  it('buys a kind once, and picks a kind you own', async () => {
    useAppStore.setState({ points: 25 });
    await render(<App />);
    await press('Show: Shop');
    const { buyOrPick } = aquarium;
    await run(() => {
      buyOrPick('clownfish');
      buyOrPick('clownfish');
    });
    expect(store().points).toBe(15);
    expect(screen.getByLabelText('Clownfish, hatches next')).toBeTruthy();
    await press('Coral Tetra, yours. Hatch it next');
    expect(store().settings.activeSpeciesId).toBe('coral-tetra');
    expect(screen.getByText('Coral Tetra hatches next.')).toBeTruthy();
  });

  it('puts coral on the square you tap', async () => {
    useAppStore.setState({ points: 5 });
    await render(<App />);
    await press('Show: Shop');
    await press('Buy Staghorn coral for 5 points');
    expect(screen.getByText('Where does it go?')).toBeTruthy();
    expect(aquarium.edit).toBe(true);
    expect(store().points).toBe(5); // nothing is paid before it stands somewhere

    await run(() => aquarium.onSquare([1, 0]));
    expect(store().tank.decor['1,0']).toBe('coral');
    expect(store().points).toBe(0);
    expect(aquarium.edit).toBe(false);
    expect(screen.getByText('Staghorn coral added.')).toBeTruthy();
  });

  it('can be left without buying', async () => {
    useAppStore.setState({ points: 5 });
    await render(<App />);
    await press('Show: Shop');
    await press('Buy Staghorn coral for 5 points');
    await press('Not now');
    expect(aquarium.placing).toBeNull();
    expect(store().points).toBe(5);
  });
});

describe('the shape', () => {
  it('does not split the tank in two', async () => {
    useAppStore.setState({ tank: { cells: [[0, 0], [1, 0], [2, 0]], decor: {}, spare: {} } });
    await render(<App />);
    await press('Show: Shape');
    expect(aquarium.edit).toBe(true);
    await run(() => aquarium.onSquare([1, 0]));
    expect(store().tank.cells).toHaveLength(3);
    expect(screen.getByText('Taking that one out would split the tank in two.')).toBeTruthy();
  });

  it('counts the squares from everything you ever hatched', async () => {
    useAppStore.setState({ earned: 2 }); // one square, with no animal left
    await render(<App />);
    await press('Show: Shape');
    expect(screen.getByText(/You have 1 square to add/)).toBeTruthy();
    await run(() => aquarium.onSquare([3, 0]));
    expect(store().tank.cells).toHaveLength(7);
  });

  it('leaves squares alone outside Shape', async () => {
    await render(<App />);
    await run(() => aquarium.onSquare([1, 0]));
    expect(store().tank.cells).toHaveLength(6);
  });
});

it('opens the settings, and close() shuts everything', async () => {
  await render(<App />);
  await press('Settings');
  expect(screen.getByText('For testing only')).toBeTruthy();
  await run(() => aquarium.close());
  expect(screen.queryByText('For testing only')).toBeNull();
});
