import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { eventsApi } from '../../api/endpoints';
import { makeEvent } from '../../test/factories';
import { renderWithProviders, testAdmin } from '../../test/render';
import { AdminEventsPage } from './AdminEventsPage';

vi.mock('../../api/endpoints', () => ({
  eventsApi: { listUpcoming: vi.fn(), search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
}));
const api = vi.mocked(eventsApi);

const rock = makeEvent({ id: 1, code: 'ROCK', name: 'Rock Night', seatsAvailable: 0, startsAt: '2099-01-01T10:00:00.000Z' });
const play = makeEvent({ id: 2, code: 'PLAY', name: 'The Play', seatsAvailable: 40, startsAt: '2099-02-01T10:00:00.000Z' });

describe('AdminEventsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.listUpcoming.mockResolvedValue([rock, play]);
    api.search.mockResolvedValue([rock, play]);
  });

  const renderPage = () => renderWithProviders(<AdminEventsPage />, { user: testAdmin });
  // Scoped to the table: toasts and dialogs also mention event names.
  const row = async (name: string) => (await within(await screen.findByRole('table')).findByText(name)).closest('tr')!;

  it('lists events with their code and seats', async () => {
    renderPage();
    const rockRow = await row('Rock Night');
    expect(within(rockRow).getByText('ROCK')).toBeInTheDocument();
    expect(within(rockRow).getByText(/sold out/i)).toBeInTheDocument();
    expect(within(await row('The Play')).getByText('40')).toBeInTheDocument();
  });

  it('can include past events', async () => {
    renderPage();
    await row('Rock Night');
    await userEvent.click(screen.getByLabelText(/include past events/i));
    expect(api.search).toHaveBeenCalledWith(expect.objectContaining({ from: '1970-01-01T00:00:00.000Z' }));
  });

  it('creates an event from the "New event" form', async () => {
    api.create.mockResolvedValue(makeEvent({ name: 'Fresh' }));
    renderPage();
    await row('Rock Night');

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    const dialog = screen.getByRole('dialog', { name: /new event/i });
    await userEvent.type(within(dialog).getByLabelText(/event code/i), 'FRESH');
    await userEvent.type(within(dialog).getByLabelText(/^name/i), 'Fresh');
    await userEvent.type(within(dialog).getByLabelText(/venue/i), 'Hall');
    await userEvent.selectOptions(within(dialog).getByLabelText(/category/i), 'comedy');
    fireEvent.change(within(dialog).getByLabelText(/date and time/i), { target: { value: '2099-06-01T20:00' } });
    await userEvent.type(within(dialog).getByLabelText(/ticket price/i), '0');
    await userEvent.type(within(dialog).getByLabelText(/seats available/i), '10');
    await userEvent.click(within(dialog).getByRole('button', { name: /create event/i }));

    await waitFor(() => expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ code: 'FRESH', category: 'comedy', seatsAvailable: 10 })));
    expect(await screen.findByText(/event created/i)).toBeInTheDocument();
    expect(api.listUpcoming).toHaveBeenCalledTimes(2);
  });

  it('edits an event', async () => {
    api.update.mockResolvedValue({ ...play, name: 'The Play (Revival)' });
    renderPage();

    await userEvent.click(within(await row('The Play')).getByRole('button', { name: /edit/i }));
    const name = within(screen.getByRole('dialog', { name: /edit event/i })).getByLabelText(/^name/i);
    await userEvent.clear(name);
    await userEvent.type(name, 'The Play (Revival)');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(api.update).toHaveBeenCalledWith(2, { name: 'The Play (Revival)' });
  });

  it('adds seats to a sold-out event', async () => {
    api.addSeats.mockResolvedValue({ ...rock, seatsAvailable: 50 });
    renderPage();

    await userEvent.click(within(await row('Rock Night')).getByRole('button', { name: /add seats/i }));
    const dialog = screen.getByRole('dialog', { name: /add seats/i });
    await userEvent.type(within(dialog).getByLabelText(/seats to add/i), '50');
    await userEvent.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    expect(api.addSeats).toHaveBeenCalledWith(1, 50);
    expect(await within(await row('Rock Night')).findByText('50')).toBeInTheDocument();
  });

  it('rejects an invalid number of seats to add', async () => {
    renderPage();
    await userEvent.click(within(await row('Rock Night')).getByRole('button', { name: /add seats/i }));
    const dialog = screen.getByRole('dialog', { name: /add seats/i });
    await userEvent.type(within(dialog).getByLabelText(/seats to add/i), '0');

    expect(within(dialog).getByText(/at least 1/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /^add seats$/i })).toBeDisabled();
  });

  it('deletes an event after confirmation', async () => {
    api.remove.mockResolvedValue(undefined);
    renderPage();

    await userEvent.click(within(await row('The Play')).getByRole('button', { name: /delete/i }));
    await userEvent.click(within(screen.getByRole('dialog', { name: /delete event/i })).getByRole('button', { name: /delete event/i }));

    expect(api.remove).toHaveBeenCalledWith(2);
    await waitFor(() => expect(within(screen.getByRole('table')).queryByText('The Play')).not.toBeInTheDocument());
  });
});
