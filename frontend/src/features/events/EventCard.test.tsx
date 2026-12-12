import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeEvent } from '../../test/fixtures';
import { EventCard } from './EventCard';

const now = new Date('2026-12-15T12:00:00Z');

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent()} now={now} onBook={() => {}} />);

    expect(screen.getByText('Indie Night')).toBeInTheDocument();
    expect(screen.getByText('Blue Frog, Mumbai')).toBeInTheDocument();
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    expect(screen.getByText('40 seats')).toBeInTheDocument();
  });

  it('opens booking for an event with seats left', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} now={now} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: 'Book tickets for Indie Night' }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables the button when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={now} onBook={() => {}} />);

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables the button once the event has started', () => {
    render(<EventCard event={makeEvent({ startsAt: '2026-12-15T11:00:00Z' })} now={now} onBook={() => {}} />);

    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });
});
