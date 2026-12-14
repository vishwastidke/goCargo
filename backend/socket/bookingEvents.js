let io = null;

// call once, right after you create the Socket.io server
export const setIo = (instance) => {
  io = instance;
};

export const notifyBookingUpdated = (bookingId, status) => {
  if (!io) return; // sockets not ready: do nothing, polling covers it
  io.to(`booking:${bookingId}`).emit('booking:updated', { bookingId, status });
};
