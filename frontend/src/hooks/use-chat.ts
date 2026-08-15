import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

export function useSendMessage(caseId: string) {
  return useMutation({
    mutationFn: ({ message, sessionId }: { message: string; sessionId?: string }) =>
      apiClient.sendChatMessage(caseId, message, sessionId),
    onError: (err: any) =>
      toast.error(err.response?.data?.detail || 'Failed to send message'),
  });
}

export function useChatHistory(caseId: string, sessionId: string) {
  return useQuery({
    queryKey: ['chat-history', caseId, sessionId],
    queryFn: () => apiClient.getChatHistory(caseId, sessionId),
    enabled: !!caseId && !!sessionId,
  });
}
