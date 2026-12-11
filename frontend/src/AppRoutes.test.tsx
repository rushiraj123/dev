import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { bookingsApi, eventsApi } from './api/endpoints';
import { sessionStore } from './api/session';
import type { User } from './api/types';
import { AppProviders, AppRoutes } from './App';
import { testAdmin, testUser } from './test/render';

vi.mock('./api/endpoints', () => ({
  authApi: { login: vi.fn(), register: vi.fn() },
  eventsApi: { listUpcoming: vi.fn(), search: vi.fn() },
  bookingsApi: { mine: vi.fn() },
}));

function renderApp(route: string, user: User | null = null) {
  if (user) sessionStore.save({ token: 't', user });
  render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>,
  );
}

describe('App routing', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(eventsApi.listUpcoming).mockResolvedValue([]);
    vi.mocked(bookingsApi.mine).mockResolvedValue([]);
  });

  it('sends anonymous visitors to the login page', async () => {
    renderApp('/bookings');
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('shows the events dashboard with navigation to a signed-in user (no admin link)', async () => {
    renderApp('/', testUser);
    const nav = screen.getByRole('navigation', { name: /main/i });
    expect(nav).toHaveTextContent(/events/i);
    expect(nav).toHaveTextContent(/my bookings/i);
    expect(nav).not.toHaveTextContent(/admin/i);
    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('shows the admin link to admins and opens the console', async () => {
    renderApp('/', testAdmin);
    await userEvent.click(screen.getByRole('link', { name: /admin/i }));
    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
  });

  it('navigates to My bookings', async () => {
    renderApp('/', testUser);
    await userEvent.click(screen.getByRole('link', { name: /my bookings/i }));
    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
  });

  it('logs out back to the login page', async () => {
    renderApp('/', testUser);
    await userEvent.click(screen.getByRole('button', { name: /log out/i }));
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(sessionStore.load()).toBeNull();
  });

  it('redirects signed-in users away from the login page', async () => {
    renderApp('/login', testUser);
    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('shows a not-found page for unknown routes', () => {
    renderApp('/nope', testUser);
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});
