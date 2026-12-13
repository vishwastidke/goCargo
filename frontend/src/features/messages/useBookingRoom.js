import { useEffect } from 'react';
import { joinBooking, leaveBooking } from '../../socket/socket.js';

export function useBookingRoom(bookingId) {
  useEffect(() => {
    if (!bookingId) return;
    joinBooking(bookingId);
    return () => leaveBooking(bookingId);
  }, [bookingId]);
}
