import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { IconMessage } from '@tabler/icons-react';
import PageContainer from '../../../components/layout/PageContainer';
import InboxList from '../../../components/booking/InboxList';
import ChatPanel from '../../../components/booking/ChatPanel';
import { chatKeys, fetchThreads } from '../api/chat.api';
import { formatRef } from '../../../config/formatRef';
function ChatPlaceholder() {
  return (
    <div className="flex h-full min-h-chat flex-col items-center justify-center gap-2 rounded-card border border-line bg-surface p-6 text-center">
      <IconMessage size={32} className="text-ink-muted" aria-hidden="true" />
      <p className="text-body text-ink">Select a chat to start</p>
      <p className="text-caption text-ink-muted">
        Choose a booking from the list to read or send messages.
      </p>
    </div>
  );
}

function ThreadHeader({ thread }) {
  if (!thread) return null;
  const headerRef = thread.iAmShipper
    ? formatRef('container', thread.containerId)
    : formatRef('booking', thread.bookingId);
  const subtextRef = thread.iAmShipper
    ? formatRef('booking', thread.bookingId)
    : formatRef('container', thread.containerId);
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-title text-ink">{`${thread.counterpartyName} | ${headerRef}`}</p>
        <p className="truncate text-caption text-ink-muted">
          {thread.origin} → {thread.destination} · {subtextRef}
        </p>
      </div>
      <Link
        to={`/app/bookings/${thread.bookingId}`}
        className="shrink-0 text-small text-accent-ink hover:underline"
      >
        View booking
      </Link>
    </div>
  );
}

export default function MessagesPage() {
  const { bookingId } = useParams();
  const { data: threads = [], isLoading } = useQuery({
    queryKey: chatKeys.threads,
    queryFn: fetchThreads,
    refetchInterval: 30_000,
  });

  const activeThreads = (threads ?? []).filter((thread) => thread.lastMessage !== null);

  const active = threads.find((t) => t.bookingId === bookingId);
  return (
    <PageContainer size="page">
      {/* Height = screen minus top bar minus page padding. Adjust if your Shell differs. */}
      <div className="grid h-[calc(100vh-theme(height.topbar)-3rem)] grid-cols-inbox gap-1">
        <div className="overflow-y-auto rounded-card border border-line bg-surface">
          <InboxList threads={activeThreads} activeId={bookingId} isLoading={isLoading} />
        </div>

        {bookingId ? (
          <ChatPanel
            key={bookingId}
            bookingId={bookingId}
            readOnly={active ? !active.isOpen : false}
            header={<ThreadHeader thread={active} />}
          />
        ) : (
          <ChatPlaceholder />
        )}
      </div>
    </PageContainer>
  );
}
