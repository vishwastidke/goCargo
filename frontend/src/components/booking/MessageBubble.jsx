import { formatClock } from '../../config/chatTime.js';

export default function MessageBubble({ message, mine }) {
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[75%] ${mine ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div
          className={`rounded-banner px-3 py-2 text-small whitespace-pre-wrap break-words ${
            mine ? 'bg-accent-soft text-accent-ink' : 'bg-page text-ink'
          } ${message.pending ? 'opacity-60' : ''}`}
        >
          {message.message}
        </div>
        <span
          className="text-caption text-ink-muted"
          title={new Date(message.createdAt).toLocaleString()}
        >
          {message.pending ? 'Sending…' : formatClock(message.createdAt)}
        </span>
      </div>
    </div>
  );
}
