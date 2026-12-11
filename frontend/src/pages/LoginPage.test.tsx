import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { authApi } from '../api/endpoints';
import { sessionStore } from '../api/session';
import { renderWithProviders, testUser } from '../test/render';
import { LoginPage } from './LoginPage';

vi.mock('../api/endpoints', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }));
const login = vi.mocked(authApi.login);

describe('LoginPage', () => {
  beforeEach(() => vi.resetAllMocks());

  const renderPage = () =>
    renderWithProviders(<LoginPage />, {
      route: '/login',
      path: '/login',
      extraRoutes: [{ path: '/', element: <p>Events home</p> }],
    });

  it('logs in, stores the session and goes to the events page', async () => {
    login.mockResolvedValue({ token: 'jwt-1', user: testUser });
    renderPage();

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'sup3r-secret');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(login).toHaveBeenCalledWith('asha@example.com', 'sup3r-secret');
    expect(await screen.findByText('Events home')).toBeInTheDocument();
    expect(sessionStore.load()).toEqual({ token: 'jwt-1', user: testUser });
  });

  it('shows the error message from the API when login fails', async () => {
    login.mockImplementation(() => Promise.reject(new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password')));
    renderPage();

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(sessionStore.load()).toBeNull();
  });

  it('links to the registration page', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute('href', '/register');
  });
});
