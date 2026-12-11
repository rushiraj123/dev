import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import { makeBooking } from '../test/factories';
import { renderWithProviders, testUser } from '../test/render';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('../api/endpoints', () => ({ bookingsApi: { mine: vi.fn(), cancel: vi.fn() } }));
const api = vi.mocked(bookingsApi);

const upcoming = makeBooking({ id: 1, tickets: 2, totalPrice: 1500, status: 'confirmed', cancellable: true });
const started = makeBooking({
  id: 2,
  status: 'confirmed',
  cancellable: false,
  event: { ...upcoming.event, id: 7, name: 'Last Year Gala', startsAt: '2020-01-01T10:00:00.000Z' },
});
const cancelled = makeBooking({
  id: 3,
  status: 'cancelled',
  cancellable: false,
  cancelledAt: '2029-12-21T10:00:00.000Z',
  event: { ...upcoming.event, id: 8, name: 'Changed My Mind Fest' },
});

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.mine.mockResolvedValue([upcoming, started, cancelled]);
  });

  const renderPage = () => renderWithProviders(<MyBookingsPage />, { user: testUser });
  const row = async (eventName: string) => (await screen.findByText(eventName)).closest('li')!;

  it("lists the user's bookings with tickets, total and status", async () => {
    renderPage();
    const first = await row("A Midsummer Night's Dream");

    expect(within(first).getByText(/2 tickets/i)).toBeInTheDocument();
    expect(within(first).getByText('₹1,500')).toBeInTheDocument();
    expect(within(first).getByText('Confirmed')).toBeInTheDocument();
    expect(within(await row('Changed My Mind Fest')).getByText('Cancelled')).toBeInTheDocument();
    expect(within(await row('Last Year Gala')).getByText(/event started/i)).toBeInTheDocument();
  });

  it('offers "Cancel" only on bookings that can still be cancelled', async () => {
    renderPage();
    expect(within(await row("A Midsummer Night's Dream")).getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(within(await row('Last Year Gala')).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(within(await row('Changed My Mind Fest')).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('cancels a booking after confirmation and shows it as cancelled', async () => {
    api.cancel.mockResolvedValue({ ...upcoming, status: 'cancelled', cancellable: false, cancelledAt: '2029-12-22T10:00:00.000Z' });
    renderPage();

    await userEvent.click(within(await row("A Midsummer Night's Dream")).getByRole('button', { name: /cancel/i }));
    const dialog = screen.getByRole('dialog', { name: /cancel this booking/i });
    await userEvent.click(within(dialog).getByRole('button', { name: /yes, cancel/i }));

    expect(api.cancel).toHaveBeenCalledWith(1);
    const updated = await row("A Midsummer Night's Dream");
    expect(await within(updated).findByText('Cancelled')).toBeInTheDocument();
    expect(within(updated).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('keeps the booking and explains why when cancellation fails', async () => {
    api.cancel.mockImplementation(() =>
      Promise.reject(new ApiError(409, 'EVENT_STARTED', 'This event has already started, so the booking can no longer be cancelled')),
    );
    renderPage();

    await userEvent.click(within(await row("A Midsummer Night's Dream")).getByRole('button', { name: /cancel/i }));
    await userEvent.click(screen.getByRole('button', { name: /yes, cancel/i }));

    expect(await screen.findByText(/already started/i)).toBeInTheDocument();
    expect(within(await row("A Midsummer Night's Dream")).getByText('Confirmed')).toBeInTheDocument();
  });

  it('shows an empty state that links to the events', async () => {
    api.mine.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });
});
