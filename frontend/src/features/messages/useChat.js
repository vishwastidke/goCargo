import { useCallback, useEffect } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { socket } from '../../socket/socket.js';
import { chatKeys, fetchMessages, postMessage, postRead } from './api/chat.api.js';
import { CHAT_EVENTS } from '../../config/chat.js';
import { ERROR_MESSAGES } from '../../config/errorMessage.js';
import { useBookingRoom } from './useBookingRoom';

function upsertMessage(data, msg) {
  if (!data) return data;
  const pages = data.pages.map((p) => ({
    ...p,
    messages: p.messages.filter(
      (m) => m.id !== msg.id && !(msg.clientId && m.clientId === msg.clientId),
    ),
  }));
  pages[0] = { ...pages[0], messages: [msg, ...pages[0].messages] }; // page 0 is newest
  return { ...data, pages };
}

function removeByClientId(data, clientId) {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((p) => ({
      ...p,
      messages: p.messages.filter((m) => m.clientId !== clientId),
    })),
  };
}

export function useChat(bookingId) {
  const qc = useQueryClient();
  const myId = useSelector((s) => s.auth.user?.id);
  const key = chatKeys.messages(bookingId);

  useBookingRoom(bookingId);

  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => fetchMessages(bookingId, pageParam),
    initialPageParam: undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!bookingId,
    // refetchInterval: 10_000,            // backup if the live connection is down1
    refetchOnWindowFocus: true,
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
  });

  // --- tell the server I have read this chat ---
  const markRead = useCallback(() => {
    if (!bookingId) return;
    postRead(bookingId)
      .then(() => {
        qc.invalidateQueries({ queryKey: chatKeys.threads });
        qc.invalidateQueries({ queryKey: chatKeys.unread });
      })
      .catch(() => {}); // not important enough to show an error
  }, [bookingId, qc]);

  // When the chat first loads
  useEffect(() => {
    if (query.isSuccess) markRead();
  }, [query.isSuccess, markRead]);

  // When the tab becomes visible again
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') markRead();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [markRead]);

  // --- live messages ---
  useEffect(() => {
    if (!bookingId) return;
    const onMessage = (msg) => {
      if (msg.bookingId !== bookingId) return;
      qc.setQueryData(key, (data) => upsertMessage(data, msg));
      if (msg.senderId !== myId && document.visibilityState === 'visible') markRead();
    };
    socket.on(CHAT_EVENTS.MESSAGE, onMessage);
    return () => socket.off(CHAT_EVENTS.MESSAGE, onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId, myId, markRead, qc]);

  // --- sending: show it at once, confirm when the server replies ---
  const sendMutation = useMutation({
    mutationFn: ({ message, clientId }) => postMessage(bookingId, { message, clientId }),
    onMutate: ({ message, clientId }) => {
      qc.setQueryData(key, (data) =>
        upsertMessage(data, {
          id: `pending-${clientId}`,
          clientId,
          bookingId,
          senderId: myId,
          message,
          createdAt: new Date().toISOString(),
          pending: true,
        }),
      );
    },
    onSuccess: (saved) => qc.setQueryData(key, (data) => upsertMessage(data, saved)),
    onError: (err, { clientId }) => {
      qc.setQueryData(key, (data) => removeByClientId(data, clientId));
      if (err?.response?.data?.code === 'CHAT_CLOSED') {
        qc.invalidateQueries({ queryKey: key });
        qc.invalidateQueries({ queryKey: ['booking', bookingId] });
      }
    },
  });

  const send = useCallback(
    (text) => sendMutation.mutateAsync({ message: text, clientId: crypto.randomUUID() }),
    [sendMutation.mutateAsync], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const error = sendMutation.error;
  // Pages come newest-first; the screen wants oldest-first
  const messages = (query.data?.pages ?? []).flatMap((p) => p.messages).reverse();

  return {
    messages,
    isOpen: query.data?.pages?.[0]?.isOpen ?? true,
    isLoading: query.isLoading,
    error: query.error,
    hasMore: !!query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadEarlier: query.fetchNextPage,
    send,
    sendError: sendMutation.error,
  };
}
