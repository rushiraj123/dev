import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, SESSION_EXPIRED_EVENT } from './client';
import { sessionStore } from './session';

const user = { id: 1, name: 'A', email: 'a@x.io', role: 'user' as const, createdAt: '' };

function mockFetch(status: number, body?: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('apiRequest', () => {
  beforeEach(() => sessionStore.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('sends JSON and the bearer token of the stored session', async () => {
    sessionStore.save({ token: 'tok-123', user });
    const fetchMock = mockFetch(200, { ok: true });

    const result = await apiRequest('/api/events/1/book', { method: 'POST', body: { tickets: 2 } });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/1/book');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ tickets: 2 }));
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok-123');
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
  });

  it('adds query parameters, skipping empty ones', async () => {
    const fetchMock = mockFetch(200, []);
    await apiRequest('/api/events/search', { query: { name: 'rock', venue: '', category: undefined, minPrice: '10' } });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=rock&minPrice=10');
  });

  it('resolves to undefined for 204 No Content', async () => {
    mockFetch(204);
    await expect(apiRequest('/api/events/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('turns an API error body into an ApiError with code, message and field errors', async () => {
    mockFetch(400, {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Name is required',
        details: [{ field: 'name', message: 'Name is required' }],
      },
    });

    const error = (await apiRequest('/api/events', { method: 'POST', body: {} }).catch((e) => e)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', message: 'Name is required' });
    expect(error.fieldErrors()).toEqual({ name: 'Name is required' });
  });

  it('clears the session and announces expiry when an authenticated request gets 401', async () => {
    sessionStore.save({ token: 'expired', user });
    mockFetch(401, { error: { code: 'UNAUTHORIZED', message: 'Session expired' } });
    const listener = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, listener);

    await expect(apiRequest('/api/bookings/me')).rejects.toBeInstanceOf(ApiError);

    expect(sessionStore.load()).toBeNull();
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
  });

  it('does not treat a failed login (401 without a session) as an expired session', async () => {
    mockFetch(401, { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
    const listener = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, listener);

    const error = (await apiRequest('/api/auth/login', { method: 'POST', body: {} }).catch((e) => e)) as ApiError;

    expect(error.code).toBe('INVALID_CREDENTIALS');
    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
  });

  it('reports network failures with a friendly message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(apiRequest('/api/events')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: expect.stringMatching(/can't reach/i),
    });
  });
});

describe('sessionStore', () => {
  it('persists and restores the session', () => {
    sessionStore.save({ token: 't', user });
    expect(sessionStore.load()).toEqual({ token: 't', user });
    sessionStore.clear();
    expect(sessionStore.load()).toBeNull();
  });

  it('ignores corrupted storage', () => {
    localStorage.setItem('eventpass.session', '{not json');
    expect(sessionStore.load()).toBeNull();
  });
});
