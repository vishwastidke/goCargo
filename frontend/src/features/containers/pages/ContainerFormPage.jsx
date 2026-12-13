import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getContainerById,
  addContainer,
  updateContainer,
  getTerminals,
} from '../api/containers.api.js';
import { useSelector } from 'react-redux';
import PageContainer from '../../../components/layout/PageContainer.jsx';
import PageHeader from '../../../components/layout/PageHeader';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import FormField from '../../../components/ui/FormField';
import ChipGroup from '../../../components/ui/ChipGroup';
import Alert from '../../../components/ui/Alert';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import { toast } from 'sonner';
import DetailsList from '../../../components/data/DetailsList.jsx';

import { buildContainerSchema } from '../containerSchema';
import {
  CATEGORIES,
  CONTAINER_TYPES,
  EDITABLE_FIELDS,
  FIELD_LABELS,
  emptyValues,
  toFormValues,
  toCreatePayload,
  toUpdatePayload,
  calcCbm,
} from '../containerFormConfig.js';

const CONTAINERS_LIST_PATH = '/app/containers';

export default function ContainerFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id); // the URL decides the mode, not the data
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useSelector((state) => state.auth?.user);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // ---------- Data ----------
  const containerQuery = useQuery({
    queryKey: ['container', id],
    queryFn: () => getContainerById(id),
    enabled: isEdit,
  });

  const terminalsQuery = useQuery({
    queryKey: ['terminals'],
    queryFn: getTerminals,
    staleTime: Infinity,
  });

  const types = CONTAINER_TYPES;

  const savedValues = useMemo(
    () => (containerQuery.data?.data ? toFormValues(containerQuery.data?.data?.containers) : null),
    [containerQuery.data?.data?.containers],
  );

  // ---------- Form ----------
  const schema = useMemo(() => buildContainerSchema(isEdit), [isEdit]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    getValues,
    formState: { errors, dirtyFields, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  // Fill the form once the container arrives (edit mode)
  useEffect(() => {
    if (savedValues) reset(savedValues);
  }, [savedValues, reset]);

  // ---------- Which fields are greyed out ----------
  // Locked fields never open after creation. Editable fields open only while editing.
  const lockedDisabled = isEdit;
  const editableDisabled = isEdit && !isEditing;

  // ---------- Live summary ----------
  const [length, width, height, price, minCbm, availCbm] = watch([
    'containerLength',
    'containerWidth',
    'containerHeight',
    'pricePerCbm',
    'minCbmRequired',
    'availableCbm',
  ]);
  const totalCbm = calcCbm(length, width, height);
  const fullValue = Number(availCbm || 0) * Number(price || 0);
  // ---------- What is changing (for the dialog) ----------
  const changes = useMemo(() => {
    if (!isEdit || !savedValues || !confirmOpen) return [];
    const current = getValues();
    return EDITABLE_FIELDS.filter((key) => dirtyFields[key]).map((key) => ({
      key,
      label: FIELD_LABELS[key],
      from: formatValue(key, savedValues[key]),
      to: formatValue(key, current[key]),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmOpen]);

  const willDeactivate =
    isEdit && savedValues?.isActive === true && getValues('isActive') === false;

  // ---------- Actions ----------
  const createMutation = useMutation({
    mutationFn: (values) => {
      try {
        const mappedPayload = toCreatePayload(values);
        return addContainer(mappedPayload);
      } catch (error) {
        console.error('Error during payload mapping:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-containers'] });
      toast.success('Published');
      navigate(CONTAINERS_LIST_PATH);
    },
    onError: (err) => toast.error(err?.res?.data?.message || 'Could not publish container'),
  });

  const updateMutation = useMutation({
    // mutationFn: () => updateContainer(id, toUpdatePayload(getValues(), dirtyFields)),

    mutationFn: (values) => {
      try {
        const mappedPayload = toUpdatePayload(getValues(), dirtyFields);
        return updateContainer(id, mappedPayload);
      } catch (error) {
        console.error('Error during payload mapping:', error);
        throw error;
      }
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['container', id] });
      queryClient.invalidateQueries({ queryKey: ['my-containers'] });
      setConfirmOpen(false);
      setIsEditing(false);
      toast.success('Updated');
    },
    onError: (err) => {
      setConfirmOpen(false);
      toast.error(err?.response?.data?.message || 'Could not update container');
    },
  });

  const handleCancelEdit = () => {
    reset(savedValues); // back to what the server has
    setIsEditing(false);
  };

  // ---------- Loading and error ----------
  if (isEdit && containerQuery.isLoading) {
    return (
      <PageContainer size="form">
        <p>Loading...</p>
      </PageContainer>
    );
  }

  if (isEdit && containerQuery.isError) {
    return (
      <PageContainer size="form">
        <Alert tone="danger">Could not load this container.</Alert>
        <div className="mt-3">
          <Button variant="secondary" onClick={() => navigate(CONTAINERS_LIST_PATH)}>
            Back to containers
          </Button>
        </div>
      </PageContainer>
    );
  }

  const terminalOptions = (terminalsQuery.data ?? []).map((t) => ({
    value: t.name,
    label: t.name,
  }));

  // ---------- Header buttons ----------
  const headerActions = isEdit ? (
    isEditing ? (
      <>
        <Button type="button" variant="secondary" onClick={handleCancelEdit}>
          Cancel
        </Button>
        <Button
          type="button"
          disabled={!isDirty}
          onClick={handleSubmit(() => setConfirmOpen(true))}
        >
          Save
        </Button>
      </>
    ) : (
      <Button type="button" onClick={() => setIsEditing(true)}>
        Edit
      </Button>
    )
  ) : null;

  return (
    <PageContainer size="form">
      <PageHeader title={isEdit ? 'Container details' : 'Add container'} actions={headerActions} />

      {isEdit && !isEditing && (
        <Alert tone="info">
          Origin, destination, type, dimensions and total weight cannot be changed after publishing.
          Click Edit to change the other details.
        </Alert>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) => createMutation.mutate(values))}
        className="grid grid-cols-1 lg:grid-cols-form gap-3 mt-3"
      >
        {/* ---------- Left: form ---------- */}
        <div className="flex flex-col gap-3">
          <Card title="Route">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Origin terminal" error={errors.originTerminal?.message}>
                <Select
                  placeholder="Select terminal"
                  disabled={lockedDisabled}
                  {...register('originTerminal')}
                >
                  {terminalOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Destination terminal" error={errors.destinationTerminal?.message}>
                <Select
                  placeholder="Select terminal"
                  disabled={lockedDisabled}
                  {...register('destinationTerminal')}
                >
                  {terminalOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label="Cut-off"
                hint="Last time cargo can be handed in"
                error={errors.cutoffAt?.message}
              >
                <Input
                  type="datetime-local"
                  disabled={editableDisabled}
                  {...register('cutoffAt')}
                />
              </FormField>
              <FormField label="Departure" error={errors.departureAt?.message}>
                <Input
                  type="datetime-local"
                  disabled={editableDisabled}
                  {...register('departureAt')}
                />
              </FormField>
              <FormField
                label="Estimated Arrival Time(ETA)"
                hint="Expected time by cargo can reach to destination"
                error={errors.estimatedArrivalAt?.message}
              >
                <Input
                  type="datetime-local"
                  disabled={editableDisabled}
                  {...register('estimatedArrivalAt')}
                />
              </FormField>
            </div>
          </Card>

          <Card title="Container">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Container type" error={errors.containerType?.message}>
                <Select
                  placeholder="Select type"
                  disabled={lockedDisabled}
                  {...register('containerType')}
                >
                  {types.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Total weight (kg)" error={errors.totalWeightKg?.message}>
                <Input type="number" disabled={lockedDisabled} {...register('totalWeightKg')} />
              </FormField>
            </div>

            <div className="mt-3">
              <Alert tone="warning">
                Enter the inside (internal) measurements of the container, not the outside size.
                Shippers book space based on these numbers, so wrong values can cause cargo that
                does not fit.
              </Alert>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-3">
              <FormField label="Inside length (m)" error={errors.containerLength?.message}>
                <Input
                  type="number"
                  step="any"
                  disabled={lockedDisabled}
                  {...register('containerLength')}
                />
              </FormField>
              <FormField label="Inside width (m)" error={errors.containerWidth?.message}>
                <Input
                  type="number"
                  step="any"
                  disabled={lockedDisabled}
                  {...register('containerWidth')}
                />
              </FormField>
              <FormField label="Inside height (m)" error={errors.containerHeight?.message}>
                <Input
                  type="number"
                  step="any"
                  disabled={lockedDisabled}
                  {...register('containerHeight')}
                />
              </FormField>
            </div>
          </Card>

          <Card title="Space available to book">
            <p className="text-small text-ink-muted mb-3">
              Enter only the space that is still free for shippers. Total CBM is{' '}
              {totalCbm ? `${totalCbm}` : 'worked out from the inside dimensions above'}.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Available CBM" error={errors.availableCbm?.message}>
                <Input
                  type="number"
                  step="any"
                  disabled={lockedDisabled}
                  {...register('availableCbm')}
                />
              </FormField>
              <FormField label="Available weight (kg)" error={errors.availableWeightKg?.message}>
                <Input
                  type="number"
                  step="any"
                  disabled={lockedDisabled}
                  {...register('availableWeightKg')}
                />
              </FormField>
            </div>
          </Card>

          <Card title="Pricing and cargo">
            <div className="grid grid-cols-2 gap-3">
              <FormField
                label="Price per CBM (₹)"
                hint={isEdit ? 'Applies to new bookings only' : undefined}
                error={errors.pricePerCbm?.message}
              >
                <Input
                  type="number"
                  step="any"
                  disabled={editableDisabled}
                  {...register('pricePerCbm')}
                />
              </FormField>
              <FormField label="Minimum CBM per booking" error={errors.minCbmRequired?.message}>
                <Input
                  type="number"
                  step="any"
                  disabled={editableDisabled}
                  {...register('minCbmRequired')}
                />
              </FormField>
            </div>

            <div className="mt-3">
              <FormField label="Categories allowed" error={errors.categoriesAllowed?.message}>
                <Controller
                  name="categoriesAllowed"
                  control={control}
                  render={({ field }) => (
                    <ChipGroup
                      multiple
                      options={CATEGORIES.map((c) => ({ value: c, label: c }))}
                      value={field.value}
                      onChange={field.onChange}
                      disabled={editableDisabled}
                    />
                  )}
                />
              </FormField>
            </div>

            {isEdit && (
              <label className="mt-3 flex items-center gap-2 text-body text-ink">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-accent"
                  disabled={editableDisabled}
                  {...register('isActive')}
                />
                Active (shippers can find and book this container)
              </label>
            )}
          </Card>

          {/* ---------- Create buttons ---------- */}
          {!isEdit && (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate(CONTAINERS_LIST_PATH)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={createMutation.isPending}>
                Publish
              </Button>
            </div>
          )}
        </div>

        {/* ---------- Right: live summary ---------- */}
        <div>
          <Card title="Summary">
            <DetailsList
              rows={[
                { label: 'Total CBM', value: totalCbm ? `${totalCbm} CBM` : '-' },
                { label: 'Available CBM', value: availCbm ? `${availCbm} CBM` : '-' },
                { label: 'Minimum booking', value: minCbm ? `${minCbm} CBM` : '-' },
                { label: 'Rate', value: price ? `₹${price} / CBM` : '-' },
              ]}
              total={{
                label: 'Value if fully booked',
                value: fullValue ? `₹${fullValue.toLocaleString('en-IN')}` : '-',
              }}
            />
          </Card>
        </div>
      </form>

      {/* ---------- Confirmation dialog (edit only) ---------- */}
      {isEdit && (
        <ConfirmDialog
          open={confirmOpen}
          title="Update container?"
          confirmLabel="Update"
          cancelLabel="Go back"
          loading={updateMutation.isPending}
          onConfirm={() => updateMutation.mutate()}
          onCancel={() => setConfirmOpen(false)}
        >
          <DetailsList
            rows={changes.map((c) => ({
              label: c.label,
              value: `${c.from}  →  ${c.to}`,
            }))}
          />
          {willDeactivate && (
            <div className="mt-3">
              <Alert tone="warning">
                This container will be hidden from search. Existing bookings are not affected.
              </Alert>
            </div>
          )}
        </ConfirmDialog>
      )}
    </PageContainer>
  );
}

// Shows values in a readable way inside the dialog
function formatValue(key, value) {
  if (key === 'categoriesAllowed') return value.length ? value.join(', ') : 'None';
  if (key === 'departureAt' || key === 'cutoffAt') {
    return value
      ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
      : '-';
  }
  if (key === 'pricePerCbm') return `₹${value}`;
  if (key === 'isActive') return value ? 'Active' : 'Inactive';
  if (key === 'availableCbm') return `${value} CBM`;
  if (key === 'availableWeightKg') return `${value} kg`;
  return String(value);
}
