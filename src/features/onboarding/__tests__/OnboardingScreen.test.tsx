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
