import { render as rtlRender, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { makeEvent } from '../../test/fixtures';
import { EventCard } from './EventCard';

const now = new Date('2026-12-15T12:00:00Z');

// Cards link to the event page, so they need a router around them.
const render = (ui: ReactElement) => rtlRender(ui, { wrapper: MemoryRouter });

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

  it('has no save button when saving is not offered (signed out)', () => {
    render(<EventCard event={makeEvent()} now={now} onBook={() => {}} />);

    expect(screen.queryByRole('button', { name: 'Save Indie Night' })).not.toBeInTheDocument();
  });

  it('saves and unsaves the event with the heart button', async () => {
    const onToggleSave = vi.fn();
    const { rerender } = render(<EventCard event={makeEvent()} now={now} onBook={() => {}} saved={false} onToggleSave={onToggleSave} />);

    const heart = screen.getByRole('button', { name: 'Save Indie Night' });
    expect(heart).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(heart);
    expect(onToggleSave).toHaveBeenCalledWith(1);

    rerender(<EventCard event={makeEvent()} now={now} onBook={() => {}} saved onToggleSave={onToggleSave} />);
    expect(screen.getByRole('button', { name: 'Save Indie Night' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('compact cards still show the price and open booking', async () => {
    const onBook = vi.fn();
    render(<EventCard event={makeEvent()} now={now} onBook={onBook} variant="compact" />);

    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Book tickets for Indie Night' }));
    expect(onBook).toHaveBeenCalled();
  });

  it('links the event name to its details page in both layouts', () => {
    const { unmount } = render(<EventCard event={makeEvent({ id: 9 })} now={now} onBook={() => {}} />);
    expect(screen.getByRole('link', { name: 'Indie Night' })).toHaveAttribute('href', '/events/9');
    unmount();

    render(<EventCard event={makeEvent({ id: 9 })} now={now} onBook={() => {}} variant="compact" />);
    expect(screen.getByRole('link', { name: 'Indie Night' })).toHaveAttribute('href', '/events/9');
  });
});
