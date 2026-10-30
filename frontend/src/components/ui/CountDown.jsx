import useCountdown from "../../hooks/useCountDown";

function format(ms) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function Countdown({
  until, // time from the server, e.g. booking.holdExpiresAt
  onExpire, // called once when it reaches zero
  className = 'text-display text-warning-ink', 
}) {
  
  const { remainingMs } = useCountdown(until, onExpire);

  return (
    <time
      role="timer"
      dateTime={`PT${Math.ceil(remainingMs / 1000)}S`}
      className={`tabular-nums ${className}`}
    >
      {format(remainingMs)}
    </time>
  );
}