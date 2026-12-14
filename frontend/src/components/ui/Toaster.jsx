import { Toaster as SonnerToaster } from 'sonner';

export default function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      duration={3000}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-start gap-2 rounded-banner border border-line bg-surface px-3 py-2 text-small text-ink shadow-float',
          title: 'text-medium font-medium',
          description: 'text-small text-ink-muted',
          success: 'border-success-line',
          error: 'border-danger-line',
        },
      }}
    />
  );
}
