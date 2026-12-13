import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { socket, useSocketConnected } from '../../socket/socket.js';
import { chatKeys } from './api/chat.api.js';
import { CHAT_EVENTS } from '../../config/chat.js';
import { useBookingRoom } from './useBookingRoom';

export function useBookingLive(bookingId) {
  const qc = useQueryClient();
  const connected = useSocketConnected();
  useBookingRoom(bookingId);
  useEffect(() => {
    if (!bookingId) return;

    const onUpdated = (payload) => {
      if (payload?.bookingId !== bookingId) return;
      qc.invalidateQueries({ queryKey: ['booking', bookingId] });
      qc.invalidateQueries({ queryKey: ['bookings'] });
      qc.invalidateQueries({ queryKey: chatKeys.messages(bookingId) }); // chat may now be closed
      qc.invalidateQueries({ queryKey: chatKeys.threads });
    };
    socket.on('booking:updated', (p) => console.log('[live] got', p));
    socket.on(CHAT_EVENTS.BOOKING_UPDATED, onUpdated);
    return () => socket.off(CHAT_EVENTS.BOOKING_UPDATED, onUpdated);
  }, [bookingId, qc]);

  socket.on('booking:updated', (p) => console.log('[live] got', p));
  // Live connection working: poll slowly as a backup. Not working: poll as before.
  return { pollMs: connected ? 120_000 : 30_000 };
}
