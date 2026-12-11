import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { endOfLocalDay, startOfLocalDay } from '../lib/datetime';
import { makeBooking, makeEvent } from '../test/factories';
import { renderWithProviders, testUser } from '../test/render';
import { EventsPage } from './EventsPage';

vi.mock('../api/endpoints', () => ({
  eventsApi: { listUpcoming: vi.fn(), search: vi.fn(), book: vi.fn() },
}));
const api = vi.mocked(eventsApi);

const rock = makeEvent({ name: 'Rock Night', category: 'concert', startsAt: '2099-01-10T19:00:00.000Z' });
const derby = makeEvent({ name: 'City Derby', category: 'sports', startsAt: '2099-02-10T19:00:00.000Z' });

describe('EventsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.listUpcoming.mockResolvedValue([rock, derby]);
    api.search.mockResolvedValue([derby]);
  });

  const renderPage = () => renderWithProviders(<EventsPage />, { user: testUser });

  it('shows all upcoming events', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'City Derby' })).toBeInTheDocument();
    expect(screen.getByText(/2 events/i)).toBeInTheDocument();
  });

  it('searches by name', async () => {
    renderPage();
    await screen.findByText('Rock Night');

    await userEvent.type(screen.getByLabelText(/search events/i), 'derby');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(api.search).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'derby' }));
    await waitFor(() => expect(screen.queryByText('Rock Night')).not.toBeInTheDocument());
  });

  it('filters by category with a single click', async () => {
    renderPage();
    await screen.findByText('Rock Night');

    await userEvent.click(screen.getByRole('button', { name: /^sports$/i }));

    expect(api.search).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'sports' }));
    expect(screen.getByRole('button', { name: /^sports$/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('filters by venue, date range and price range', async () => {
    renderPage();
    await screen.findByText('Rock Night');

    await userEvent.click(screen.getByRole('button', { name: /more filters/i }));
    await userEvent.type(screen.getByLabelText(/venue/i), 'stadium');
    fireEvent.change(screen.getByLabelText(/from date/i), { target: { value: '2099-01-01' } });
    fireEvent.change(screen.getByLabelText(/to date/i), { target: { value: '2099-03-01' } });
    await userEvent.type(screen.getByLabelText(/min price/i), '100');
    await userEvent.type(screen.getByLabelText(/max price/i), '500');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(api.search).toHaveBeenLastCalledWith({
      name: '',
      venue: 'stadium',
      category: '',
      from: startOfLocalDay('2099-01-01'),
      to: endOfLocalDay('2099-03-01'),
      minPrice: '100',
      maxPrice: '500',
    });
  });

  it('clears all filters and shows every upcoming event again', async () => {
    renderPage();
    await screen.findByText('Rock Night');
    await userEvent.click(screen.getByRole('button', { name: /^sports$/i }));
    await waitFor(() => expect(screen.queryByText('Rock Night')).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: /clear filters/i }));

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(api.listUpcoming).toHaveBeenCalledTimes(2);
  });

  it('books tickets through the dialog and refreshes the list', async () => {
    api.book.mockResolvedValue(makeBooking({ tickets: 1, event: { ...rock } }));
    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Rock Night' })).closest('article')!;
    await userEvent.click(within(card).getByRole('button', { name: /book/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(api.book).toHaveBeenCalledWith(rock.id, 1);
    expect(await screen.findByText(/booked 1 ticket/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.listUpcoming).toHaveBeenCalledTimes(2);
  });

  it('shows a friendly empty state', async () => {
    api.listUpcoming.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('shows an error with a retry button when loading fails', async () => {
    api.listUpcoming.mockImplementationOnce(() => Promise.reject(new ApiError(0, 'NETWORK_ERROR', "Can't reach the server.")));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.");
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
  });
});
