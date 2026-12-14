import * as AlertDialog from '@radix-ui/react-alert-dialog';
import Button from './Button';

export default function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm" />

        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-auth -translate-x-1/2 -translate-y-1/2 rounded-card border border-line bg-surface p-4 shadow-float focus:outline-none">
          <AlertDialog.Title className="text-title text-ink">{title}</AlertDialog.Title>

          {message && (
            <AlertDialog.Description className="mt-1 text-small text-ink-soft">
              {message}
            </AlertDialog.Description>
          )}

          {children && <div className="mt-3">{children}</div>}

          <div className="mt-4 flex justify-end gap-2">
            {/* Radix puts focus on Cancel first, the safe choice */}
            <AlertDialog.Cancel asChild>
              <Button
                variant="secondary"
                disabled={loading}
                onClick={(e) => {
                  e.preventDefault();
                  onCancel();
                }}
              >
                {cancelLabel}
              </Button>
            </AlertDialog.Cancel>

            <AlertDialog.Action asChild>
              <Button
                variant={tone === 'danger' ? 'danger' : 'primary'}
                loading={loading}
                onClick={(e) => {
                  e.preventDefault();
                  onConfirm();
                }}
              >
                {confirmLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
