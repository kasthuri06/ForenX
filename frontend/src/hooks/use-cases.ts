import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

export function useCases(params?: {
  page?: number; page_size?: number; search?: string;
  status?: string; priority?: string;
}) {
  return useQuery({
    queryKey: ['cases', params],
    queryFn: () => apiClient.listCases(params),
  });
}

export function useCase(id: string) {
  return useQuery({
    queryKey: ['case', id],
    queryFn: () => apiClient.getCase(id),
    enabled: !!id,
  });
}

export function useCreateCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof apiClient.createCase>[0]) => apiClient.createCase(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cases'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Case created successfully');
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to create case'),
  });
}

export function useUpdateCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof apiClient.updateCase>[1] }) =>
      apiClient.updateCase(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['cases'] });
      qc.invalidateQueries({ queryKey: ['case', id] });
      toast.success('Case updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to update case'),
  });
}

export function useDeleteCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.deleteCase(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cases'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Case deleted');
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to delete case'),
  });
}
