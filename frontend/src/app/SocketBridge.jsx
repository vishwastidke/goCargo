import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { socket } from '../socket/socket.js';
import { chatKeys } from '../features/messages/api/chat.api.js';
import { CHAT_EVENTS, CHAT_ROLES } from '../config/chat.js';

export default function SocketBridge() {
  const qc = useQueryClient();
  const user = useSelector((s) => s.auth?.user?.data);

  const canChat = !!user && CHAT_ROLES.includes(user.role);
  const hasConnectedBefore = useRef(false);
  // Connect after login, disconnect on logout
  useEffect(() => {
    if (!canChat) return;
    socket.connect();
    return () => {
      socket.disconnect();
      hasConnectedBefore.current = false;
    };
  }, [canChat, user?.id]);

  useEffect(() => {
    const refreshLists = () => {
      qc.invalidateQueries({ queryKey: chatKeys.threads });
      qc.invalidateQueries({ queryKey: chatKeys.unread });
    };

    // After a reconnect, reload anything we may have missed while offline
    const onConnect = () => {
      if (hasConnectedBefore.current) {
        qc.invalidateQueries({ queryKey: ['chat'] });
        qc.invalidateQueries({ queryKey: ['booking'] });
        qc.invalidateQueries({ queryKey: ['bookings'] });
      }
      hasConnectedBefore.current = true;
    };

    socket.on('connect', onConnect);
    socket.on(CHAT_EVENTS.INBOX_UPDATED, refreshLists);
    socket.on(CHAT_EVENTS.READ, refreshLists);
    return () => {
      socket.off('connect', onConnect);
      socket.off(CHAT_EVENTS.INBOX_UPDATED, refreshLists);
      socket.off(CHAT_EVENTS.READ, refreshLists);
    };
  }, [qc]);

  return null;
}
