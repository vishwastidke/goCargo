import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { chatKeys, fetchUnread } from './api/chat.api';
import { CHAT_ROLES } from '../../config/chat.js';

export function useHasUnread() {
  const role = useSelector((s) => s.auth.user?.role);
  const { data } = useQuery({
    queryKey: chatKeys.unread,
    queryFn: fetchUnread,
    enabled: CHAT_ROLES.includes(role),
    staleTime: 60_000,
  });
  return !!data?.unread;
}
