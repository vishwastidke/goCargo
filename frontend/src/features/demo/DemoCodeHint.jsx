import { useQuery } from '@tanstack/react-query';
import { IconKey } from '@tabler/icons-react';
import { fetchDeliveryHint } from './api/demo.api.js';
import { DEMO_ENABLED } from '../../config/demo.js';

export function DemoCodeHint({ bookingId, active }) {
  const { data } = useQuery({
    queryKey: ['demo-code', bookingId],
    queryFn: () => fetchDeliveryHint(bookingId),
    enabled: DEMO_ENABLED && active,
    retry: false,
  });
  if (!data) return null;

  return (
    <div className="flex items-center gap-2 rounded-banner border border-accent-line bg-accent-soft p-3">
      <IconKey size={16} className="text-accent-ink" aria-hidden="true" />
      <p className="text-small text-accent-ink">
        Demo hint: in real life only the shipper and receiver see this code. It is shown here so you
        can finish the demo.
      </p>
      <span className="ml-auto text-title text-accent-ink">{data.code}</span>
    </div>
  );
}
