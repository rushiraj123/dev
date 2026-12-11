import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { fromDateTimeLocal, toDateTimeLocal } from '../lib/datetime';
import { makeEvent } from '../test/factories';
import { renderWithProviders } from '../test/render';
import { EventForm } from './EventForm';

describe('EventForm', () => {
  const fillAll = async () => {
    await userEvent.type(screen.getByLabelText(/event code/i), 'jazz-01');
    await userEvent.type(screen.getByLabelText(/^name/i), 'Jazz by the Bay');
    await userEvent.type(screen.getByLabelText(/venue/i), 'Marine Drive');
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'concert');
    fireEvent.change(screen.getByLabelText(/date and time/i), { target: { value: '2099-05-01T19:30' } });
    await userEvent.type(screen.getByLabelText(/ticket price/i), '1999.50');
    await userEvent.type(screen.getByLabelText(/seats available/i), '150');
  };

  it('creates an event with typed values and an ISO start time', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<EventForm onSubmit={onSubmit} onCancel={() => {}} />);

    await fillAll();
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'JAZZ-01',
      name: 'Jazz by the Bay',
      venue: 'Marine Drive',
      category: 'concert',
      startsAt: fromDateTimeLocal('2099-05-01T19:30'),
      price: 1999.5,
      seatsAvailable: 150,
    });
  });

  it('validates before submitting', async () => {
    const onSubmit = vi.fn();
    renderWithProviders(<EventForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.type(screen.getByLabelText(/ticket price/i), '-5');
    await userEvent.type(screen.getByLabelText(/seats available/i), '2.5');
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(screen.getByText(/code is required/i)).toBeInTheDocument();
    expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/date and time is required/i)).toBeInTheDocument();
    expect(screen.getByText(/price cannot be negative/i)).toBeInTheDocument();
    expect(screen.getByText(/whole number/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('when editing, is pre-filled and only sends the fields that changed', async () => {
    const event = makeEvent({ code: 'ROCK', name: 'Rock Night', price: 500, seatsAvailable: 20 });
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<EventForm event={event} onSubmit={onSubmit} onCancel={() => {}} />);

    expect(screen.getByLabelText(/event code/i)).toHaveValue('ROCK');
    expect(screen.getByLabelText(/date and time/i)).toHaveValue(toDateTimeLocal(event.startsAt));

    await userEvent.clear(screen.getByLabelText(/^name/i));
    await userEvent.type(screen.getByLabelText(/^name/i), 'Rock Night II');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Rock Night II' });
  });

  it('shows a duplicate event code error next to the code field', async () => {
    const onSubmit = vi.fn().mockImplementation(() =>
      Promise.reject(new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with code "JAZZ-01" already exists')),
    );
    renderWithProviders(<EventForm onSubmit={onSubmit} onCancel={() => {}} />);

    await fillAll();
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/event code/i)).toHaveAttribute('aria-invalid', 'true');
  });
});
