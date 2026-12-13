import { Server } from 'socket.io';
import * as cookie from 'cookie';
import jwt from 'jsonwebtoken';
import { setIO } from './emmiter.js';
import { canAccessBooking } from '../src/services/chat.services.js';
import { ROOMS, SOCKET_ACTIONS } from '../src/utils/constants.js';

// Match these to what your authenticate middleware uses
const ACCESS_COOKIE_NAME = 'accessToken';
const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET;

const reply = (ack, data) => typeof ack === 'function' && ack(data);

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL, // same value as your Express CORS
      credentials: true, // lets the cookie travel
    },
  });
  const parseCookies = (header = '') =>
    Object.fromEntries(
      header
        .split(';')
        .map((part) => part.trim().split('='))
        .filter(([key]) => key)
        .map(([key, ...rest]) => [key, decodeURIComponent(rest.join('='))]),
    );
  // Login check, once when the connection starts
  io.use((socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie || '');
      const token = cookies[ACCESS_COOKIE_NAME];
      if (!token) return next(new Error('UNAUTHORIZED'));

      const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
      // Use the same field names your token has
      socket.data.user = { id: decoded.id, role: decoded.role };
      next();
    } catch (err) {
      console.log('[io auth] failed:', err.message);
      next(new Error('UNAUTHORIZED')); // bad or expired token
    }
  });

  io.on('connection', (socket) => {
    const { id: userId } = socket.data.user;

    //Everyone gets their own room (inbox list and unread dots)
    socket.join(ROOMS.user(userId));

    //Joining a booking room: only that booking's shipper or LSP
    socket.on(SOCKET_ACTIONS.JOIN_BOOKING, async (payload, ack) => {
      try {
        const bookingId = payload?.bookingId;
        const allowed = await canAccessBooking(bookingId, userId);
        if (!allowed) return reply(ack, { ok: false, code: 'NOT_FOUND' });

        await socket.join(ROOMS.booking(bookingId));
        reply(ack, { ok: true });
      } catch (err) {
        console.error('[socket] join failed', err.message);
        reply(ack, { ok: false, code: 'SERVICE_UNAVAILABLE' });
      }
    });

    socket.on(SOCKET_ACTIONS.LEAVE_BOOKING, (payload) => {
      if (typeof payload?.bookingId === 'string') {
        socket.leave(ROOMS.booking(payload.bookingId));
      }
    });
  });

  setIO(io); // from now on the emitter can send
  return io;
}
