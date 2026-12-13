import { errorText } from './errorMessage.js';

export function handleHoldError(error, { setFieldErrors, setAlert, refetchContainer }) {
  const data = error?.response?.data;

  if (data?.code === 'VALIDATION_ERROR' && data.details?.fields) {
    setFieldErrors(data.details.fields);
    return;
  }
  if (['NOT_ENOUGH_SPACE', 'NOT_ENOUGH_WEIGHT'].includes(data?.code)) {
    refetchContainer();
  }
  setAlert({ code: data?.code, text: errorText(error) });
}
