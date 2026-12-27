/**
 * The settings sheet: that each control changes the setting it names, and that the testing buttons
 * hatch what they say. The store's own tests cover what the actions do; what they cannot see is a
 * button wired to the wrong one, or one whose label names a different animal than you get.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';

import { GOLDEN_KOI_SPECIES_ID, STARTER_SPECIES_ID } from '@/features/pet/model';
import { useTimerStore } from '@/features/timer/useTimerStore';
import { useAppStore } from '@/store';
import { SettingsSheet } from '../SettingsSheet';

const fish = () => useAppStore.getState().fish;
const onClose = jest.fn();

beforeEach(() => {
  onClose.mockClear();
  useAppStore.getState().resetAll();
  useAppStore.setState({ hydrated: true });
});

describe('SettingsSheet: the look', () => {
  it('starts on automatic and saves a choice', async () => {
    await render(<SettingsSheet onClose={onClose} />);
    expect(screen.getByLabelText('Look: Automatic').props.accessibilityState.selected).toBe(true);

    await fireEvent.press(screen.getByLabelText('Look: Night'));
    expect(useAppStore.getState().settings.look).toBe('night');

    await fireEvent.press(screen.getByLabelText('Look: Automatic'));
    expect(useAppStore.getState().settings.look).toBe('auto');
  });

  it('changes the break in steps of five, and not below five', async () => {
    await render(<SettingsSheet onClose={onClose} />);
    expect(screen.getByLabelText('Shorter break').props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(screen.getByLabelText('Longer break'));
    expect(useAppStore.getState().settings.shortBreakMinutes).toBe(10);
    expect(useAppStore.getState().settings.workMinutes).toBe(25);
  });
});

describe('SettingsSheet: haptics and closing', () => {
  it('turns haptics off', async () => {
    await render(<SettingsSheet onClose={onClose} />);
    await fireEvent(screen.getByLabelText('Haptics'), 'valueChange', false);
    expect(useAppStore.getState().settings.hapticsEnabled).toBe(false);
  });

  it('closes with its button', async () => {
    await render(<SettingsSheet onClose={onClose} />);
    await fireEvent.press(screen.getByLabelText('Close settings'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('SettingsSheet: the testing buttons', () => {
  it('gives an egg and closes, so the egg shows', async () => {
    await render(<SettingsSheet onClose={onClose} />);
    await fireEvent.press(screen.getByText('Give me an egg'));
    expect(useAppStore.getState().eggs).toHaveLength(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('gives 50 points', async () => {
    await render(<SettingsSheet onClose={onClose} />);
    await fireEvent.press(screen.getByText('Give me 50 points'));
    expect(useAppStore.getState().points).toBe(50);
  });

  it('says they are for testing', async () => {
    await render(<SettingsSheet onClose={onClose} />);
    expect(screen.getByText('For testing only')).toBeTruthy();
  });

  it('asks before deleting everything', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    useAppStore.getState().debugHatchFry(0);
    useTimerStore.getState().start();
    await render(<SettingsSheet onClose={onClose} />);

    await fireEvent.press(screen.getByText('Start all over'));
    expect(fish()).toHaveLength(1); // nothing is gone yet

    const buttons = alert.mock.calls[0]![2]!;
    expect(buttons.find((b) => b.style === 'cancel')!.onPress).toBeUndefined();
    await act(async () => buttons.find((b) => b.style === 'destructive')!.onPress!());
    expect(fish()).toHaveLength(0);
    expect(useTimerStore.getState().timer.status).toBe('idle');
    expect(onClose).toHaveBeenCalledTimes(1); // or the sheet would hide the welcome screen
    alert.mockRestore();
  });

  it('hatches a Fry of the active species when its button is pressed', async () => {
    await render(<SettingsSheet onClose={onClose} />);

    await fireEvent.press(screen.getByText('Hatch a Coral Tetra Fry'));

    expect(fish()).toHaveLength(1);
    expect(fish()[0]).toMatchObject({ speciesId: STARTER_SPECIES_ID, stage: 'fry', health: 'healthy' });
  });

  it('assembles a mergeable trio by pressing the Fry button three times', async () => {
    await render(<SettingsSheet onClose={onClose} />);

    await fireEvent.press(screen.getByText('Hatch a Coral Tetra Fry'));
    await fireEvent.press(screen.getByText('Hatch a Coral Tetra Fry'));
    await fireEvent.press(screen.getByText('Hatch a Coral Tetra Fry'));

    expect(fish()).toHaveLength(3);
    const merge = useAppStore.getState().mergeFish(
      fish().map((f) => f.id),
      1_700_000_000_000,
    );
    expect(merge.ok).toBe(true);
    expect(useAppStore.getState().fish[0].stage).toBe('juvenile');
  });

  it('hatches the species its Fry button names, once a different species is active', async () => {
    useAppStore.getState().debugAddPoints(100);
    useAppStore.getState().buySpecies(GOLDEN_KOI_SPECIES_ID);
    useAppStore.getState().setActiveSpecies(GOLDEN_KOI_SPECIES_ID);
    await render(<SettingsSheet onClose={onClose} />);

    await fireEvent.press(screen.getByText('Hatch a Golden Koi Fry'));

    expect(fish()[0].speciesId).toBe(GOLDEN_KOI_SPECIES_ID);
  });

  it('names the species the store would really hatch, not an unowned active id', async () => {
    // `activeSpeciesId` is the one settings field that can name a species the user does not own
    // (a hand-edited or future-refunded payload). The store falls back to the starter; the label
    // has to fall back with it, or the button lies about what it is about to do.
    useAppStore.setState((s) => ({
      settings: { ...s.settings, activeSpeciesId: GOLDEN_KOI_SPECIES_ID },
    }));
    await render(<SettingsSheet onClose={onClose} />);

    expect(screen.queryByText('Hatch a Golden Koi Fry')).toBeNull();
    await fireEvent.press(screen.getByText('Hatch a Coral Tetra Fry'));

    expect(fish()[0].speciesId).toBe(STARTER_SPECIES_ID);
  });

  it('hatches a Juvenile of some owned species when the random-species button is pressed', async () => {
    await render(<SettingsSheet onClose={onClose} />);

    await fireEvent.press(screen.getByText('Hatch a random Juvenile'));

    expect(fish()).toHaveLength(1);
    expect(fish()[0].stage).toBe('juvenile');
    expect(fish()[0].speciesId).toBe(STARTER_SPECIES_ID); // the only species owned by default
  });

  it('leaves stats and the streak alone — no debug action fakes accountability', async () => {
    const before = useAppStore.getState().stats;
    await render(<SettingsSheet onClose={onClose} />);

    await fireEvent.press(screen.getByText('Hatch a Coral Tetra Fry'));
    await fireEvent.press(screen.getByText('Hatch a random Juvenile'));

    expect(useAppStore.getState().stats).toEqual(before);
  });

  it('leaves fish health alone — hatching is not a way to cure or sicken anything', async () => {
    useAppStore.setState({
      fish: [{ id: 'sick-fish', speciesId: STARTER_SPECIES_ID, stage: 'fry', bornAt: 0, health: 'sick' }],
    });
    await act(async () => {}); // let the store settle before rendering
    await render(<SettingsSheet onClose={onClose} />);

    await fireEvent.press(screen.getByText('Hatch a Coral Tetra Fry'));

    expect(useAppStore.getState().fish.find((f) => f.id === 'sick-fish')?.health).toBe('sick');
  });
});
