import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeEvent } from '../test/factories';
import { EventCard } from './EventCard';

const NOW = new Date('2030-01-01T10:00:00.000Z');

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent({ code: 'MONSOON-26' })} now={NOW} onBook={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Monsoon Indie Nights' })).toBeInTheDocument();
    expect(screen.getByText('Phoenix Arena, Mumbai')).toBeInTheDocument();
    expect(screen.getByText('₹1,499')).toBeInTheDocument();
    expect(screen.getByText('120 seats left')).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
    expect(screen.getByText('MONSOON-26')).toBeInTheDocument();
  });

  it('calls onBook with the event when "Book" is clicked', async () => {
    const event = makeEvent();
    const onBook = vi.fn();
    render(<EventCard event={event} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /^book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables the button for a sold-out event', async () => {
    const onBook = vi.fn();
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={NOW} onBook={onBook} />);

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onBook).not.toHaveBeenCalled();
  });

  it('disables the button for an event that has already started', () => {
    render(<EventCard event={makeEvent({ startsAt: '2030-01-01T09:00:00.000Z' })} now={NOW} onBook={() => {}} />);

    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });

  it('warns when only a few seats are left', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 3 })} now={NOW} onBook={() => {}} />);
    expect(screen.getByText('Only 3 seats left')).toBeInTheDocument();
  });

  it('can hide the Book button (e.g. admin catalogue views)', () => {
    render(<EventCard event={makeEvent()} now={NOW} />);
    expect(screen.queryByRole('button', { name: /book/i })).not.toBeInTheDocument();
  });
});
