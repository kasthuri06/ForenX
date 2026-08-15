import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';
import type { TimeOfDeathRequest } from '@/types';

export function useAutopsyReports(caseId: string) {
  return useQuery({
    queryKey: ['autopsy-reports', caseId],
    queryFn: () => apiClient.listAutopsyReports(caseId),
    enabled: !!caseId,
    refetchInterval: (query) => {
      const data = query.state.data as any;
      const reports = data?.reports ?? [];
      const hasPending = reports.some(
        (r: any) => r.status === 'pending' || r.status === 'processing'
      );
      return hasPending ? 3000 : false;
    },
  });
}

export function useAutopsyReport(id: string) {
  return useQuery({
    queryKey: ['autopsy-report', id],
    queryFn: () => apiClient.getAutopsyReport(id),
    enabled: !!id,
  });
}

export function useUploadAutopsyReport(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, textContent }: { file?: File; textContent?: string }) =>
      apiClient.uploadAutopsyReport(caseId, file, textContent),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['autopsy-reports', caseId] });
      qc.invalidateQueries({ queryKey: ['case', caseId] });
      toast.success('Autopsy report uploaded — AI analysis started');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Upload failed'),
  });
}

export function useEstimateTimeOfDeath() {
  return useMutation({
    mutationFn: (data: TimeOfDeathRequest) => apiClient.estimateTimeOfDeath(data),
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Estimation failed'),
  });
}
