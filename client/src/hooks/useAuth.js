import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';

export function useAuth() {
  const query = useQuery({ queryKey: ['auth'], queryFn: () => api.get('/auth/me').then((response) => response.data), retry: false, staleTime: 5 * 60 * 1000 });
  return { ...query, user: query.data || null };
}
