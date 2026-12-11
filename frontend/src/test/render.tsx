import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { sessionStore } from '../api/session';
import type { User } from '../api/types';
import { AuthProvider } from '../auth/AuthContext';
import { ToastProvider } from '../components/Toast';

export const testUser: User = { id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'user', createdAt: '' };
export const testAdmin: User = { id: 2, name: 'Admin', email: 'admin@example.com', role: 'admin', createdAt: '' };

interface Options {
  route?: string;
  /** Logged-in user, if any. */
  user?: User | null;
  /** Extra routes so tests can assert on redirects. */
  extraRoutes?: Array<{ path: string; element: ReactElement }>;
  path?: string;
}

/** Renders `ui` at `route` inside the app's providers. */
export function renderWithProviders(ui: ReactElement, { route = '/', user = null, extraRoutes = [], path = '*' }: Options = {}) {
  if (user) sessionStore.save({ token: 'test-token', user });
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path={path} element={ui} />
            {extraRoutes.map((r) => (
              <Route key={r.path} path={r.path} element={r.element} />
            ))}
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}
