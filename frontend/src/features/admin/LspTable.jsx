import { useState } from 'react';
import DataTable from '../../components/data/DataTable.jsx';
import Button from '../../components/ui/Button';
import StatusPill from '../../components/ui/StatusPill.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { toast } from 'sonner';
import { errorText } from '../../config/errorMessage.js';
import { formatDateTime } from '../../config/formatDate.js';
import { useLspDecision } from './hooks.js';

const DIALOG_TEXT = {
  approve: {
    title: 'Approve this LSP?',
    message: 'They will be able to log in and list containers.',
    confirmLabel: 'Approve',
    done: 'Approved',
    tone: 'primary',
  },
  reject: {
    title: 'Reject this LSP?',
    message: 'They will not be able to log in. This cannot be undone in V1.',
    confirmLabel: 'Reject',
    done: 'Rejected',
    tone: 'danger',
  },
};

export default function LspTable({ data, isLoading, emptyState }) {
  const [target, setTarget] = useState(null);
  const decision = useLspDecision();

  const closeDialog = () => setTarget(null);

  const confirm = () => {
    decision.mutate(
      { id: target.lsp.id, action: target.action },
      {
        onSuccess: () => toast.success(DIALOG_TEXT[target.action].done),
        onError: (err) => toast.error(errorText(err)),
        onSettled: closeDialog,
      },
    );
  };

  const columns = [
    {
      header: 'Company',
      accessorKey: 'companyName',
      cell: ({ row }) => (
        <div>
          <div className="text-ink">{row.original.companyName}</div>
          <div className="text-caption text-ink-muted">{row.original.email}</div>
        </div>
      ),
    },
    { header: 'Address', accessorKey: 'companyAddress' },
    { header: 'Contact', accessorKey: 'contact' },
    {
      header: 'Applied',
      accessorKey: 'appliedAt',
      cell: ({ getValue }) => formatDateTime(getValue()),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: ({ getValue }) => <StatusPill status={getValue()?.toString().toUpperCase()} />,
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === 'PENDING' ? (
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={() => setTarget({ lsp: row.original, action: 'reject' })}
            >
              Reject
            </Button>
            <Button size="sm" onClick={() => setTarget({ lsp: row.original, action: 'approve' })}>
              Approve
            </Button>
          </div>
        ) : null,
    },
  ];

  const text = target ? DIALOG_TEXT[target.action] : null;

  return (
    <>
      <DataTable
        columns={columns}
        data={data ?? []}
        isLoading={isLoading}
        emptyState={emptyState}
        pageSize={10}
      />

      <ConfirmDialog
        open={Boolean(target)}
        title={text?.title}
        message={target ? `${target.lsp.companyName}: ${text.message}` : ''}
        confirmLabel={text?.confirmLabel}
        tone={text?.tone}
        loading={decision.isPending}
        onConfirm={confirm}
        onCancel={closeDialog}
      />
    </>
  );
}
