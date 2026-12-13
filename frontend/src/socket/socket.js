import { io } from 'socket.io-client';
import { useSyncExternalStore } from 'react';
import { SOCKET_ACTIONS } from '../config/chat.js';
import { fetchUnread } from '../features/messages/api/chat.api.js';

export const socket = io(import.meta.env.VITE_SOCKET_URL, {
  autoConnect: false, // we connect after login
  withCredentials: true, // sends the login cookie
  transports: ['websocket'],
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !socket.connected) socket.connect();
});

// --- booking rooms, with a count per room ---
const rooms = new Map();
// const joinNow = (bookingId) =>
//   socket.emit(SOCKET_ACTIONS.JOIN_BOOKING, { bookingId });

socket.on('connect', () => console.log('[socket] connected', socket.id));
socket.on('connect_error', (e) => console.log('[socket] error:', e.message));
socket.on('disconnect', (reason) => console.log('[socket] disconnected:', reason));

const joinNow = (bookingId) =>
  socket.emit(SOCKET_ACTIONS.JOIN_BOOKING, { bookingId }, (res) =>
    console.log('[socket] join', bookingId, res),
  );

export function joinBooking(bookingId) {
  const count = rooms.get(bookingId) || 0;
  rooms.set(bookingId, count + 1);
  if (count === 0 && socket.connected) joinNow(bookingId);
}

export function leaveBooking(bookingId) {
  const count = (rooms.get(bookingId) || 0) - 1;
  if (count > 0) {
    rooms.set(bookingId, count);
    return;
  }
  rooms.delete(bookingId);
  if (socket.connected) socket.emit(SOCKET_ACTIONS.LEAVE_BOOKING, { bookingId });
}

// --- after every (re)connect, join the rooms we still care about ---
let refreshTried = false;

socket.on('connect', () => {
  refreshTried = false;
  rooms.forEach((_, bookingId) => joinNow(bookingId));
});

// Login cookie expired: refresh it once, then connect again
socket.on('connect_error', async (err) => {
  if (err.message !== 'UNAUTHORIZED' || refreshTried) return;
  refreshTried = true;
  try {
    await fetchUnread();
    socket.connect();
  } catch {}
});

const subscribe = (callback) => {
  socket.on('connect', callback);
  socket.on('disconnect', callback);
  return () => {
    socket.off('connect', callback);
    socket.off('disconnect', callback);
  };
};

export const useSocketConnected = () => useSyncExternalStore(subscribe, () => socket.connected);
