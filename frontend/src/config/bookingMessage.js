const time = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

export const BLOCK_MESSAGES = {
  BOOKING_WINDOW_CLOSED: (i) =>
    `Booking closed at ${time(i.windowClosesAt)}, 15 minutes before cut-off (${time(
      i.container.cutoffAt,
    )}). Please choose another container.`,
  CUTOFF_PASSED: () => 'The cut-off time for this container has passed.',
  NOT_ENOUGH_SPACE: () => 'This container is full.',
};
