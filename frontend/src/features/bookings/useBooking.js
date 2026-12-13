import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createHold, releaseHold, listBookings, getBooking } from './api/bookings.api.js';
import { getBookingUiState, isFinalUiState } from '../../config/bookingUiStatus.js';

const POLL_MS = 45_000; // spec: 30 to 60 seconds while not final
const FINAL = ['EXPIRED', 'DELIVERED'];

export const bookingKeys = {
  list: ['bookings', 'list'],
  one: (id) => ['bookings', 'one', id],
};

export function useBooking(id) {
  return useQuery({
    queryKey: bookingKeys.one(id),
    queryFn: () => getBooking(id),
    // Stop polling once the booking is in a final state.
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      const ui = getBookingUiState(data.booking, data.transitSteps);
      return isFinalUiState(ui) ? false : POLL_MS;
    },
    refetchOnWindowFocus: true,
    // A 404 means missing or not yours. Do not retry it.
    //retry: (count, err) => err?.response?.status !== 404 && count < 2,
  });
}

export function useBookings() {
  return useQuery({
    queryKey: bookingKeys.list,
    queryFn: listBookings,
    refetchInterval: 15_000,
  });
}

export function useCreateHold() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createHold,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: bookingKeys.list });
    },
  });
}

export function useReleaseHold(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => releaseHold(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: bookingKeys.one(id) });
      qc.invalidateQueries({ queryKey: bookingKeys.list });
    },
  });
}
