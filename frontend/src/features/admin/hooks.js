import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminApi from './api/admin.api.js';

export const adminKeys = {
  overview: ['admin', 'overview'],
  lsps: (status) => ['admin', 'lsps', status ?? 'ALL'],
  shippers: ['admin', 'shippers'],
  containers: ['admin', 'containers'],
  bookings: ['admin', 'bookings'],
};

export const useAdminOverview = () =>
  useQuery({ queryKey: adminKeys.overview, queryFn: adminApi.getOverview });

export const useAdminLsps = (status) =>
  useQuery({
    queryKey: adminKeys.lsps(status),
    queryFn: () => adminApi.getLsps(status),
  });

export const useAdminShippers = () =>
  useQuery({ queryKey: adminKeys.shippers, queryFn: adminApi.getShippers });

export const useAdminContainers = () =>
  useQuery({ queryKey: adminKeys.containers, queryFn: adminApi.getContainers });

export const useAdminBookings = () =>
  useQuery({ queryKey: adminKeys.bookings, queryFn: adminApi.getBookings });

// action is "approve" or "reject"
export function useLspDecision() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, action }) =>
      action === 'approve' ? adminApi.approveLsp(id) : adminApi.rejectLsp(id),
    // runs after success or failure, so the screen always shows the real state
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}
