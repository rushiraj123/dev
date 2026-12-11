import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { makeBooking, makeEvent } from '../test/factories';
import { BookingDialog } from './BookingDialog';

vi.mock('../api/endpoints', () => ({ eventsApi: { book: vi.fn() } }));
const book = vi.mocked(eventsApi.book);

describe('BookingDialog', () => {
  const event = makeEvent({ name: 'Jazz by the Bay', price: 1999, seatsAvailable: 4 });

  beforeEach(() => vi.resetAllMocks());

  const renderDialog = (props: Partial<Parameters<typeof BookingDialog>[0]> = {}) => {
    const onClose = vi.fn();
    const onBooked = vi.fn();
    render(<BookingDialog event={event} onClose={onClose} onBooked={onBooked} {...props} />);
    return { onClose, onBooked };
  };
  const quantity = () => screen.getByLabelText(/number of tickets/i) as HTMLInputElement;

  it('starts at one ticket and shows the total', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: /book tickets/i })).toBeInTheDocument();
    expect(screen.getByText('Jazz by the Bay')).toBeInTheDocument();
    expect(quantity().value).toBe('1');
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹1,999');
  });

  it('steps the quantity between 1 and the seats available, updating the total', async () => {
    renderDialog();
    const increase = screen.getByRole('button', { name: /increase/i });
    const decrease = screen.getByRole('button', { name: /decrease/i });

    expect(decrease).toBeDisabled();
    for (let i = 0; i < 3; i += 1) await userEvent.click(increase);

    expect(quantity().value).toBe('4');
    expect(increase).toBeDisabled();
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹7,996');
  });

  it('explains and blocks a typed quantity above the seats available', async () => {
    renderDialog();
    await userEvent.clear(quantity());
    await userEvent.type(quantity(), '9');

    expect(screen.getByText(/only 4 seats are available/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });

  it('blocks a quantity that is not a whole number of at least 1', async () => {
    renderDialog();
    await userEvent.clear(quantity());
    await userEvent.type(quantity(), '0');

    expect(screen.getByText(/at least 1/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });

  it('books the chosen number of tickets and reports the booking', async () => {
    const booking = makeBooking({ tickets: 2 });
    book.mockResolvedValue(booking);
    const { onBooked } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /increase/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(book).toHaveBeenCalledWith(event.id, 2);
    expect(onBooked).toHaveBeenCalledWith(booking);
  });

  it('shows the API error when booking fails', async () => {
    book.mockImplementation(() => Promise.reject(new ApiError(409, 'INSUFFICIENT_SEATS', 'Only 1 seat is available')));
    const { onBooked } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat is available');
    expect(onBooked).not.toHaveBeenCalled();
  });

  it('closes on Cancel and on Escape', async () => {
    const { onClose } = renderDialog();
    await userEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
