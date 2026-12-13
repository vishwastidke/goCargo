export function getApiError(err) {
  const data = err?.response?.data ?? {};
  return {
    code: data?.code ?? null,
    details: data.details ?? data.errors ?? {},
    message: data.message ?? 'Something went wrong. Please try again.',
  };
}
