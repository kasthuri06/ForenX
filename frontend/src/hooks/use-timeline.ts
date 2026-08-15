import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';
import type { TimelineEvent } from '@/types';

export function useTimeline(caseId: string, eventType?: string) {
  return useQuery({
    queryKey: ['timeline', caseId, eventType],
    queryFn: () => apiClient.getTimelineEvents(caseId, eventType),
    enabled: !!caseId,
  });
}

export function useCreateTimelineEvent(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<TimelineEvent>) =>
      apiClient.createTimelineEvent(caseId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['timeline', caseId] });
      toast.success('Timeline event added');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Failed to add event'),
  });
}
