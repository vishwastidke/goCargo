import { Link } from 'react-router-dom';
import StatusPill from '../ui/StatusPill';
import { formatListTime } from '../../config/chatTime.js';
import { formatRef } from '../../config/formatRef.js';
export default function InboxList({ threads, activeId, isLoading }) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 p-3">
        <p>Loading...</p>
      </div>
    );
  }

  if (threads.length === 0) {
    return (
      <div className="flex items-center justify-center">
        <p className="p-4 text-small text-ink-muted  ">No chats yet</p>
      </div>
    );
  }

  return (
    <ul>
      {threads.map((t) => {
        const active = t.bookingId === activeId;
        const headerRef = t.iAmShipper
          ? formatRef('booking', t.bookingId)
          : formatRef('container', t.containerId);
        const subtextRef = t.iAmShipper
          ? formatRef('container', t.containerId)
          : formatRef('booking', t.bookingId);
        return (
          <li key={t.bookingId} className="border-b border-line last:border-b-0">
            <Link
              to={`/app/messages/${t.bookingId}`}
              aria-current={active ? 'true' : undefined}
              className={`block px-3 py-3  ${active ? 'bg-accent-line' : 'hover:bg-page'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  {t.unread && (
                    <>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full bg-accent"
                        aria-hidden="true"
                      />
                      <span className="sr-only">Unread messages</span>
                    </>
                  )}
                  <span
                    className={`truncate text-body text-ink ${
                      t.unread ? 'font-medium' : 'font-normal'
                    }`}
                  >
                    {t.counterpartyName} | {subtextRef}
                  </span>
                </div>

                <div className="shrink-0">
                  <StatusPill status={t.status.toUpperCase()} />
                </div>
              </div>

              <div className=" flex items-center justify-between gap-2">
                <span className="truncate text-caption text-ink-muted">
                  {t.origin} → {t.destination} · {headerRef}
                </span>
              </div>

              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="truncate text-small text-ink-soft">
                  {t.lastMessage
                    ? `${t.lastMessage.fromMe ? 'You: ' : ''}${t.lastMessage.preview}`
                    : 'No messages yet'}
                </span>
                {t.lastMessage && (
                  <span className="shrink-0 text-caption text-ink-muted">
                    {formatListTime(t.lastMessage.at)}
                  </span>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
