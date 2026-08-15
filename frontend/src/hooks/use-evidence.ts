import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

export function useEvidence(caseId: string, params?: {
  page?: number;
  page_size?: number;
  evidence_type?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ['evidence', caseId, params],
    queryFn: () => apiClient.listEvidence(caseId, params),
    enabled: !!caseId,
  });
}

export function useUploadEvidence(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      file, title, description, tags,
    }: { file: File; title: string; description?: string; tags?: string[] }) =>
      apiClient.uploadEvidence(caseId, file, title, description, tags),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['evidence', caseId] });
      qc.invalidateQueries({ queryKey: ['case', caseId] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Evidence uploaded successfully');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Upload failed'),
  });
}

export function useDeleteEvidence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.deleteEvidence(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['evidence'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Evidence deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Delete failed'),
  });
}
