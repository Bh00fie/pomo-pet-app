import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { AccountPanel } from '../AccountPanel';
import { useAccountStore } from '../engine';

const mockCloud = { logIn: jest.fn(), signUp: jest.fn(), withGoogle: jest.fn(), sendNewPassword: jest.fn() };
const mockLogOut = jest.fn();
const mockDelete = jest.fn();
jest.mock('../engine', () => {
  const { create } = jest.requireActual('zustand');
  return {
    useAccountStore: create(() => ({ user: null, expired: null, ready: true, state: 'saved' })),
    connect: async () => mockCloud,
    logOut: (...a: unknown[]) => mockLogOut(...a),
    deleteAccount: (...a: unknown[]) => mockDelete(...a),
  };
});

jest.mock('../cloud', () => ({ googleWorks: true }));

const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const show = async (props = {}) => {
  await render(<AccountPanel onClose={jest.fn()} {...props} />);
  await act(async () => {});
};

beforeEach(() => {
  jest.clearAllMocks();
  useAccountStore.setState({ user: null, expired: null, state: 'saved' });
});

it('logs in with an email and a password', async () => {
  await show();
  await type('Email', ' me@example.com ');
  await type('Password', 'a-good-password');
  await press('Log in');
  expect(mockCloud.logIn).toHaveBeenCalledWith('me@example.com', 'a-good-password');
});

it('makes an account, and wants a password of 8 characters', async () => {
  await show({ startsNew: true });
  await type('Email', 'me@example.com');
  await type('Password', 'short');
  await press('Make my account');
  expect(mockCloud.signUp).not.toHaveBeenCalled();
  expect(screen.getByText('Use a password of at least 8 characters.')).toBeTruthy();
  await type('Password', 'long-enough');
  await press('Make my account');
  expect(mockCloud.signUp).toHaveBeenCalledWith('me@example.com', 'long-enough');
});

it('goes from logging in to making an account and back', async () => {
  await show();
  await press('I am new here, make an account');
  expect(screen.getByLabelText('Make my account')).toBeTruthy();
  await press('I already have an account');
  expect(screen.getByLabelText('Log in')).toBeTruthy();
});

it('says in words what went wrong, and nothing when you closed the Google window yourself', async () => {
  mockCloud.logIn.mockRejectedValue(Object.assign(new Error(), { code: 'auth/invalid-credential' }));
  await show();
  await type('Email', 'me@example.com');
  await type('Password', 'a-good-password');
  await press('Log in');
  expect(screen.getByText(/^The email or the password is not right/)).toBeTruthy();
  mockCloud.withGoogle.mockRejectedValue(Object.assign(new Error(), { code: 'auth/popup-closed-by-user' }));
  await press('Continue with Google');
  expect(screen.queryByText(/not right|did not work/)).toBeNull();
});

it('sends a message for a new password', async () => {
  await show();
  await press('I forgot my password');
  expect(mockCloud.sendNewPassword).not.toHaveBeenCalled();
  await type('Email', 'me@example.com');
  await press('I forgot my password');
  expect(mockCloud.sendNewPassword).toHaveBeenCalledWith('me@example.com');
});

describe('once you are logged in', () => {
  beforeEach(() => useAccountStore.setState({ user: { uid: 'me', email: 'me@example.com', hasPassword: true } }));

  it('warns before it logs out with something that is not saved', async () => {
    mockLogOut.mockResolvedValueOnce('not-saved');
    await show();
    await press('Log out');
    expect(screen.getByText('Not everything is saved')).toBeTruthy();
    mockLogOut.mockResolvedValueOnce('out');
    await press('Log out anyway');
    expect(mockLogOut).toHaveBeenLastCalledWith({ anyway: true });
  });

  it('asks for the password before it deletes the account', async () => {
    await show();
    await press('Delete my account');
    expect(mockDelete).not.toHaveBeenCalled();
    await type('Your password', 'a-good-password');
    await press('Delete my account');
    expect(mockDelete).toHaveBeenCalledWith('a-good-password');
  });

  it('asks nobody for a password who logs in with Google', async () => {
    useAccountStore.setState({ user: { uid: 'me', email: 'me@example.com', hasPassword: false } });
    await show();
    await press('Delete my account');
    expect(screen.queryByLabelText('Your password')).toBeNull();
    await press('Delete my account');
    expect(mockDelete).toHaveBeenCalledWith(null);
  });
});
