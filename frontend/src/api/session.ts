import type { User } from './types';

export interface Session {
  token: string;
  user: User;
}

const STORAGE_KEY = 'eventpass.session';

/** Persists the logged-in session in localStorage so a refresh keeps you signed in. */
export const sessionStore = {
  load(): Session | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  },
  save(session: Session): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  },
  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};
