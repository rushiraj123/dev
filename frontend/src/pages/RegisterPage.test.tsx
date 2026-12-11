import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { authApi } from '../api/endpoints';
import { renderWithProviders, testUser } from '../test/render';
import { RegisterPage } from './RegisterPage';

vi.mock('../api/endpoints', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }));
const register = vi.mocked(authApi.register);

describe('RegisterPage', () => {
  beforeEach(() => vi.resetAllMocks());

  const renderPage = () =>
    renderWithProviders(<RegisterPage />, {
      route: '/register',
      path: '/register',
      extraRoutes: [{ path: '/', element: <p>Events home</p> }],
    });

  const fill = async (name: string, email: string, password: string) => {
    if (name) await userEvent.type(screen.getByLabelText(/full name/i), name);
    if (email) await userEvent.type(screen.getByLabelText(/email/i), email);
    if (password) await userEvent.type(screen.getByLabelText(/password/i), password);
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
  };

  it('registers and signs the user in', async () => {
    register.mockResolvedValue({ token: 'jwt', user: testUser });
    renderPage();

    await fill('Asha Rao', 'asha@example.com', 'sup3r-secret');

    expect(register).toHaveBeenCalledWith('Asha Rao', 'asha@example.com', 'sup3r-secret');
    expect(await screen.findByText('Events home')).toBeInTheDocument();
  });

  it('checks the password length before calling the API', async () => {
    renderPage();
    await fill('Asha', 'asha@example.com', 'short');

    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('shows field errors returned by the API next to the field', async () => {
    register.mockImplementation(() => Promise.reject(new ApiError(400, 'VALIDATION_ERROR', 'Email must be a valid email address', [
        { field: 'email', message: 'Email must be a valid email address' },
      ])));
    renderPage();
    await fill('Asha', 'asha@nowhere', 'sup3r-secret');

    expect(await screen.findByText('Email must be a valid email address')).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a conflict such as an email that is already registered', async () => {
    register.mockImplementation(() => Promise.reject(new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists')));
    renderPage();
    await fill('Asha', 'asha@example.com', 'sup3r-secret');

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists');
  });
});
