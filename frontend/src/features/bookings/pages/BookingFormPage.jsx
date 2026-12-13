import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { buildBookingSchema } from '../bookingSchema.js';
import { readPrefill } from '../prefill';
import { BLOCK_MESSAGES } from '../../../config/bookingMessage.js';
import { calcCbm } from '../bookingSchema.js';
import { calcAmount } from '../../../config/money.js';
import { getBookingInfo } from '../api/bookings.api.js';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Textarea from '../../../components/ui/TextArea';
import FormField from '../../../components/ui/FormField';
import Card from '../../../components/ui/Card';
import Alert from '../../../components/ui/Alert';
import PageContainer from '../../../components/layout/PageContainer';
import StateCard from '../../../components/data/StateCard';
import ContainerSummary from '../../../components/ui/ContainerSummary';
import PriceSummary from '../../../components/ui/PriceSummary';
import { bookingPath, payPath } from '../../../constants/routes.js';
import { useCreateHold } from '../useBooking.js';
import { buildHoldPayload } from '../buildHoldPayload.js';
import { handleHoldError } from '../../../config/handleHoldError.js';

export default function BookingFormPage() {
  const { containerId } = useParams();

  const useBookingInfo = (containerId) =>
    useQuery({
      queryKey: ['booking-info', containerId],
      queryFn: () => getBookingInfo(containerId),
      staleTime: 0,
      retry: false, // a 404 should show the "not available" card straight away
    });

  const { data: info, isLoading, isError } = useBookingInfo(containerId);

  if (isLoading)
    return (
      <PageContainer size="form">
        <p>Loading...</p>
      </PageContainer>
    );

  if (isError || info?.reason === 'CONTAINER_NOT_AVAILABLE') {
    return (
      <PageContainer size="form">
        <StateCard
          tone="neutral"
          icon="ban"
          title="This container is no longer available"
          message="It may have been removed or closed for booking."
          action={
            <Link
              to="/app/find"
              className="cursor-pointer bg-surface text-ink border border-sky-500 shadow-sm hover:bg-page hover:shadow-md hover:shadow-sky-500/30 transition-shadow px-4 py-2 rounded"
            >
              Find another container
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return <BookingForm info={info} />;
}

function BookingForm({ info }) {
  const { container } = info;
  const [searchParams] = useSearchParams();

  const schema = useMemo(() => buildBookingSchema(container), [container]);
  const defaultValues = useMemo(
    () => readPrefill(searchParams, container),
    // prefill only once, later typing must not be overwritten
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues, mode: 'onTouched' });

  // live CBM and price
  const [l, w, h] = watch(['length', 'width', 'height']).map(Number);
  const cbm = l > 0 && w > 0 && h > 0 ? calcCbm(l, w, h) : 0;
  const amount = cbm > 0 ? calcAmount(cbm, container.pricePerCbm) : '0.00';

  // why the form is locked, if it is
  const blockedReason = !info.bookable ? info.reason : null;
  const alreadyHolding = Boolean(info.myActiveHold);
  const locked = Boolean(blockedReason) || alreadyHolding;

  const navigate = useNavigate();
  const createHold = useCreateHold();
  const submitting = createHold.isPending;
  const [clickedMode, setClickedMode] = useState(null);

  const [pageAlert, setPageAlert] = useState(null);

  const refetchContainer = () => getBookingInfo.refetch();

  const submit = (mode /* 'hold' | 'pay' */) =>
    handleSubmit(
      async (values) => {
        setClickedMode(mode);
        if (submitting) return; // extra double-click guard
        try {
          const data = await createHold.mutateAsync(buildHoldPayload(container.id, values));
          navigate(mode === 'pay' ? payPath(data.bookingId) : bookingPath(data.bookingId));
        } catch (err) {
          handleHoldError(err, {
            setError, // from React Hook Form
            setPageAlert, // your state for the page-level Alert
            refetchContainer, // refetch of the container info query
            ALREADY_HOLDING: getBookingInfo.data?.myActiveHold,
          });
        }
      },
      (errors) => console.log('Form validation failed:', errors),
    );

  return (
    <PageContainer size="form">
      <div className="flex flex-col gap-3">
        {blockedReason && <Alert tone="warning">{BLOCK_MESSAGES[blockedReason](info)}</Alert>}
        {alreadyHolding && (
          <Alert tone="warning">
            You already have a booking on hold here.{' '}
            <Link className="text-accent-ink" to={`/bookings/${info.myActiveHold}`}>
              View that booking
            </Link>
          </Alert>
        )}

        <div className="grid grid-cols-form gap-3">
          {/* LEFT: form */}
          <form className="flex flex-col gap-3" noValidate>
            <fieldset disabled={locked || isSubmitting} className="flex flex-col gap-3">
              <Card title="Cargo">
                <div className="grid grid-cols-3 gap-3">
                  <FormField label="Length (m)" error={errors.length?.message}>
                    <Input type="number" step="0.01" {...register('length')} />
                  </FormField>
                  <FormField label="Width (m)" error={errors.width?.message}>
                    <Input type="number" step="0.01" {...register('width')} />
                  </FormField>
                  <FormField label="Height (m)" error={errors.height?.message}>
                    <Input type="number" step="0.01" {...register('height')} />
                  </FormField>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <FormField label="Weight (kg)" error={errors.weightKg?.message}>
                    <Input type="number" step="0.01" {...register('weightKg')} />
                  </FormField>
                  <FormField label="Category" error={errors.category?.message}>
                    <Select {...register('category')}>
                      <option value="">Select</option>
                      {container.categoriesAllowed.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>
                <div className="mt-3">
                  <FormField
                    label="Handling instructions (optional)"
                    error={errors.instructions?.message}
                  >
                    <Textarea rows={3} maxLength={500} {...register('instructions')} />
                  </FormField>
                </div>
              </Card>

              <Card title="Receiver (consignee)">
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Name " error={errors.consigneeName?.message}>
                    <Input {...register('consigneeName')} />
                  </FormField>
                  <FormField label="Company" error={errors.consigneeCompany?.message}>
                    <Input {...register('consigneeCompany')} />
                  </FormField>
                  <FormField label="Email " error={errors.consigneeEmail?.message}>
                    <Input type="email" {...register('consigneeEmail')} />
                  </FormField>
                  <FormField label="Phone" error={errors.consigneePhone?.message}>
                    <Input {...register('consigneePhone')} />
                  </FormField>
                </div>
              </Card>

              <div className="flex items-start gap-3">
                <div className="flex flex-col gap-1">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={submitting}
                    loading={submitting && clickedMode === 'hold'}
                    onClick={submit('hold')}
                  >
                    Hold space
                  </Button>
                  <span className="text-caption text-ink-muted">
                    Reserve for 15 minutes, pay later
                  </span>
                </div>
                <Button
                  type="button"
                  disabled={submitting}
                  loading={submitting && clickedMode === 'pay'}
                  onClick={submit('pay')}
                >
                  Pay now · ₹{amount}
                </Button>
              </div>
            </fieldset>
          </form>

          {/* RIGHT: summary */}
          <div className="flex flex-col gap-3">
            <ContainerSummary container={container} bookingClosesAt={info.windowClosesAt} />
            <PriceSummary cbm={cbm} rate={container.pricePerCbm} amount={amount} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
