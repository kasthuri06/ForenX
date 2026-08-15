import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

export function useAnomalies(caseId: string) {
  return useQuery({
    queryKey: ['anomalies', caseId],
    queryFn: () => apiClient.getAnomalies(caseId),
    enabled: !!caseId,
  });
}

export function useDetectAnomalies(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.detectAnomalies(caseId),
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ['anomalies', caseId] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success(`Detection complete: ${data.total ?? 0} anomalies found`);
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Detection failed'),
  });
}

export function useResolveAnomaly(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) =>
      apiClient.resolveAnomaly(id, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['anomalies', caseId] });
      toast.success('Anomaly marked as resolved');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Failed to resolve anomaly'),
  });
}
