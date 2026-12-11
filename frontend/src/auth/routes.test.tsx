import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SESSION_EXPIRED_EVENT } from '../api/client';
import { renderWithProviders, testAdmin, testUser } from '../test/render';
import { RequireAdmin, RequireAuth } from './routes';

const loginRoute = { path: '/login', element: <p>Login screen</p> };

describe('RequireAuth', () => {
  it('redirects anonymous visitors to the login page', () => {
    renderWithProviders(
      <RequireAuth>
        <p>Secret events</p>
      </RequireAuth>,
      { route: '/', path: '/', extraRoutes: [loginRoute] },
    );
    expect(screen.getByText('Login screen')).toBeInTheDocument();
    expect(screen.queryByText('Secret events')).not.toBeInTheDocument();
  });

  it('shows the page to logged-in users', () => {
    renderWithProviders(
      <RequireAuth>
        <p>Secret events</p>
      </RequireAuth>,
      { user: testUser, path: '/', extraRoutes: [loginRoute] },
    );
    expect(screen.getByText('Secret events')).toBeInTheDocument();
  });

  it('sends the user back to login when the session expires', () => {
    renderWithProviders(
      <RequireAuth>
        <p>Secret events</p>
      </RequireAuth>,
      { user: testUser, path: '/', extraRoutes: [loginRoute] },
    );
    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    });
    expect(screen.getByText('Login screen')).toBeInTheDocument();
  });
});

describe('RequireAdmin', () => {
  it('blocks regular users', () => {
    renderWithProviders(
      <RequireAdmin>
        <p>Admin console</p>
      </RequireAdmin>,
      { user: testUser, path: '/' },
    );
    expect(screen.queryByText('Admin console')).not.toBeInTheDocument();
    expect(screen.getByText(/admins only/i)).toBeInTheDocument();
  });

  it('lets admins in', () => {
    renderWithProviders(
      <RequireAdmin>
        <p>Admin console</p>
      </RequireAdmin>,
      { user: testAdmin, path: '/' },
    );
    expect(screen.getByText('Admin console')).toBeInTheDocument();
  });
});
