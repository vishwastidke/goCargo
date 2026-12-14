import { BrandHeader } from './BrandHeader';

export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-page p-6">
      <div className="w-full max-w-auth rounded-card border border-line bg-surface p-6">
        <BrandHeader size="lg" />
        {children}
      </div>
    </div>
  );
}
