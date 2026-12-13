import { useLayoutEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import { useChat } from '../../features/messages/useChat.js';
import { useSelector } from 'react-redux';

export default function ChatPanel({ bookingId, readOnly = false, header = null }) {
  const myId = useSelector((s) => s.auth?.user?.data?.id);
  const chat = useChat(bookingId);
  const locked = !chat.isOpen;
  const listRef = useRef(null);
  const stickToBottom = useRef(true); // are we looking at the newest messages?
  const oldHeightRef = useRef(null); // used when older messages are added on top

  const lastId = chat.messages[chat.messages.length - 1]?.id;

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (oldHeightRef.current !== null) {
      // Older messages were added above: keep the same messages in view
      el.scrollTop = el.scrollHeight - oldHeightRef.current;
      oldHeightRef.current = null;
      return;
    }
    if (stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [lastId, chat.messages.length, chat.isLoading]);

  const onScroll = () => {
    const el = listRef.current;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const loadEarlier = () => {
    oldHeightRef.current = listRef.current.scrollHeight;
    chat.loadEarlier();
  };

  const handleSend = (text) => {
    stickToBottom.current = true;
    return chat.send(text);
  };

  if (chat.error?.response?.status === 404) {
    return (
      <div className="flex min-h-chat items-center justify-center rounded-card border border-line bg-surface p-6 text-body text-ink-muted">
        This chat is not available.
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-chat flex-col rounded-card border border-line bg-surface">
      {header && (
        <div className="border-b border-line p-3 rounded-t-card bg-accent-soft">{header}</div>
      )}

      <div
        ref={listRef}
        onScroll={onScroll}
        role="log"
        aria-live="polite"
        className="flex flex-1 flex-col gap-2 overflow-y-auto p-4"
      >
        {chat.isLoading && <p>Loading...</p>}

        {chat.hasMore && (
          <button
            type="button"
            onClick={loadEarlier}
            disabled={chat.loadingMore}
            className="self-center text-small text-accent-ink hover:underline focus:outline-none focus:ring-2 focus:ring-accent-line rounded-control"
          >
            {chat.loadingMore ? 'Loading…' : 'Load earlier messages'}
          </button>
        )}

        {!chat.isLoading && chat.messages.length === 0 && (
          <p className="m-auto text-small text-ink-muted">
            {locked ? 'No messages in this chat.' : 'No messages yet. Say hello.'}
          </p>
        )}

        {chat.messages.map((m) => (
          <MessageBubble key={m.id} message={m} mine={m.senderId === myId} />
        ))}
      </div>

      {chat.sendError && (
        <p className="px-4 pb-2 text-caption text-danger-ink" role="alert">
          {chat.sendError}
        </p>
      )}

      {locked ? (
        <div className="border-t border-line bg-page p-3 text-small text-ink-muted">
          This chat is closed. You can still read earlier messages.
        </div>
      ) : (
        <MessageInput onSend={handleSend} />
      )}
    </div>
  );
}
