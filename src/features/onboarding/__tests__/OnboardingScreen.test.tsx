import { fireEvent, render, screen } from '@testing-library/react-native';

import { useAppStore } from '@/store';
import { OnboardingScreen } from '../OnboardingScreen';

it('has one button on the phone, and says nothing about an account', async () => {
  await render(<OnboardingScreen />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.queryByText(/account|log in|already have/i)).toBeNull();
  await fireEvent.press(screen.getByLabelText('Fill my tank'));
  expect(useAppStore.getState().onboardingCompletedAt).not.toBeNull();
});

it('gives one free egg, also after a double tap, and it is no session', () => {
  useAppStore.getState().resetAll();
  useAppStore.getState().completeOnboarding();
  useAppStore.getState().completeOnboarding();
  const { eggs, fish, stats, points } = useAppStore.getState();
  expect(eggs).toEqual([expect.objectContaining({ speciesId: 'coral-tetra', stage: 'fry' })]);
  expect(fish).toEqual([]);
  expect(points).toBe(0);
  expect(stats).toMatchObject({ completedSessions: 0, focusMsByDate: {}, currentStreak: 0, lastCompletedLocalDate: null });
});
