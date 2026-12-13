import { useState } from 'react';
import { IconSearch, IconContainer, IconLayoutDashboard } from '@tabler/icons-react';
import Button from '../../components/ui/Button';
import { demoLogin } from './api/demo.api';

export const DEMO_ENABLED = import.meta.env.VITE_DEMO_MODE === 'true';

const ROLES = [
  {
    role: 'shipper',
    title: 'Shipper',
    Icon: IconSearch,
    text: 'Find container space, book it, pay and track your cargo.',
  },
  {
    role: 'lsp',
    title: 'Consolidator (LSP)',
    Icon: IconContainer,
    text: 'See bookings on your containers and hand over cargo with the code.',
  },
  {
    role: 'admin',
    title: 'Admin',
    Icon: IconLayoutDashboard,
    text: 'Review LSP applications and look over the whole platform.',
  },
];

export function DemoLoginPanel({ onLoggedIn }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  async function start(role) {
    setBusy(role);
    setError('');
    try {
      onLoggedIn(await demoLogin(role));
    } catch {
      setError('Could not start the demo. Please try again.');
      setBusy(null);
    }
  }

  return (
    <section className="mx-auto max-w-page px-6 py-8">
      <h2 className="text-heading text-ink">Try the live demo</h2>
      <p className="mt-1 text-body text-ink-soft">
        No signup needed. All data is made up and resets every night. Demo accounts are shared, so
        if you get logged out, just click again.
      </p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {ROLES.map(({ role, title, text, Icon }) => (
          <div
            key={role}
            className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4"
          >
            <Icon size={20} className="text-accent" aria-hidden="true" />
            <div>
              <p className="text-title text-ink">{title}</p>
              <p className="mt-1 text-small text-ink-soft">{text}</p>
            </div>
            <Button
              variant="secondary"
              loading={busy === role}
              disabled={busy !== null}
              onClick={() => start(role)}
            >
              Continue as {title}
            </Button>
          </div>
        ))}
      </div>
      {error && <p className="mt-3 text-small text-danger-ink">{error}</p>}
    </section>
  );
}
