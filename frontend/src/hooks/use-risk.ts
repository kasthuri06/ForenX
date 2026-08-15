import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

export function useRiskScore(caseId: string) {
  return useQuery({
    queryKey: ['risk-score', caseId],
    queryFn: () => apiClient.getRiskScore(caseId),
    enabled: !!caseId,
  });
}

export function useCalculateRiskScore(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.calculateRiskScore(caseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['risk-score', caseId] });
      qc.invalidateQueries({ queryKey: ['case', caseId] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Risk score calculated');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Calculation failed'),
  });
}
