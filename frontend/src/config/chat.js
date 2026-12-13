export const CHAT_MAX_LENGTH = 1000;
export const CHAT_ROLES = ['SHIPPER', 'LSP']; // admin has no chat

export const CHAT_EVENTS = {
  MESSAGE: 'chat:message',
  INBOX_UPDATED: 'inbox:updated',
  READ: 'chat:read',
  BOOKING_UPDATED: 'booking:updated',
};

export const SOCKET_ACTIONS = {
  JOIN_BOOKING: 'booking:join',
  LEAVE_BOOKING: 'booking:leave',
};

// Same rule as the backend: open only while HELD or CONFIRMED
export const isChatOpen = (status) => status === 'HELD' || status === 'CONFIRMED';
export const isFinalStatus = (status) => status === 'EXPIRED' || status === 'DELIVERED';
