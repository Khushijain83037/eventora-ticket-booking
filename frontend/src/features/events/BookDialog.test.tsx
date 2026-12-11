import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '../../api/client';
import { makeBooking, makeEvent } from '../../test/fixtures';
import { BookDialog } from './BookDialog';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, api: { ...actual.api, bookTickets: vi.fn() } };
});

const bookTickets = vi.mocked(api.bookTickets);

function setup(seatsAvailable = 40) {
  const onBooked = vi.fn();
  const onClose = vi.fn();
  render(
    <MemoryRouter>
      <BookDialog event={makeEvent({ seatsAvailable })} onClose={onClose} onBooked={onBooked} />
    </MemoryRouter>,
  );
  return { onBooked, onClose, user: userEvent.setup() };
}

const ticketInput = () => screen.getByRole('spinbutton', { name: 'Tickets' });
const confirm = () => screen.getByRole('button', { name: /confirm booking/i });

describe('BookDialog', () => {
  // Braces matter: Vitest runs a function returned from beforeEach as teardown.
  beforeEach(() => {
    bookTickets.mockReset();
  });

  it('starts at one ticket and shows the total', () => {
    setup();

    expect(screen.getByRole('dialog', { name: 'Indie Night' })).toBeInTheDocument();
    expect(ticketInput()).toHaveValue(1);
    expect(screen.getByTestId('total')).toHaveTextContent('₹1,500');
  });

  it('updates the total when tickets are added', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Add a ticket' }));

    expect(ticketInput()).toHaveValue(2);
    expect(screen.getByTestId('total')).toHaveTextContent('₹3,000');
  });

  it('cannot go above the seats left', async () => {
    const { user } = setup(2);

    await user.click(screen.getByRole('button', { name: 'Add a ticket' }));

    expect(screen.getByRole('button', { name: 'Add a ticket' })).toBeDisabled();
  });

  it('explains an invalid ticket count and blocks booking', async () => {
    const { user } = setup();

    await user.clear(ticketInput());
    await user.type(ticketInput(), '41');

    expect(screen.getByText('Only 40 seats are left')).toBeInTheDocument();
    expect(confirm()).toBeDisabled();
  });

  it('books once even if the button is clicked twice, then confirms', async () => {
    let resolve!: (v: { booking: ReturnType<typeof makeBooking> }) => void;
    bookTickets.mockReturnValue(new Promise((r) => (resolve = r)));
    const { user, onBooked } = setup();

    await user.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await user.dblClick(confirm());

    expect(bookTickets).toHaveBeenCalledTimes(1);
    expect(bookTickets).toHaveBeenCalledWith(1, 2);
    expect(confirm()).toBeDisabled();

    resolve({ booking: makeBooking({ tickets: 2 }) });

    expect(await screen.findByText('2 tickets booked')).toBeInTheDocument();
    expect(onBooked).toHaveBeenCalledTimes(1);
  });

  it('shows the server message when booking fails', async () => {
    bookTickets.mockRejectedValue(new ApiError(409, 'CONFLICT', 'Only 1 seat is left'));
    const { user, onBooked } = setup();

    await user.click(confirm());

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat is left');
    expect(onBooked).not.toHaveBeenCalled();
  });
});
