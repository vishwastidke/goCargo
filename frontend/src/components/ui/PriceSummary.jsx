import Card from './Card';
import DetailsList from '../data/DetailsList';

export default function PriceSummary({ cbm, rate, amount }) {
  const hasCbm = cbm > 0;

  return (
    <Card title="Price">
      <DetailsList
        rows={[
          { label: 'Volume', value: hasCbm ? `${cbm} CBM` : '-' },
          { label: 'Rate', value: `₹${rate} per CBM` },
        ]}
        total={{ label: 'Total', value: hasCbm ? `₹${amount}` : '-' }}
      />
      <p className="mt-2 text-caption text-ink-muted">The price is locked when you hold or pay.</p>
    </Card>
  );
}
