'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

const schema = z.object({
  event_type: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  event_time: z.string().min(1),
  source: z.string().min(1),
  location: z.string().optional(),
  confidence: z.coerce.number().min(0).max(1).default(1.0),
});

type FormData = z.infer<typeof schema>;
interface Props { open: boolean; onClose: () => void; caseId: string; }

export function CreateTimelineEventDialog({ open, onClose, caseId }: Props) {
  const { register, handleSubmit, setValue, reset } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (data: FormData) => apiClient.createTimelineEvent(caseId, {
      ...data,
      event_time: new Date(data.event_time).toISOString(),
    }),
    onSuccess: () => { toast.success('Timeline event added'); reset(); onClose(); },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to add event'),
  });

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) { reset(); onClose(); } }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Add Timeline Event</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Event Type *</Label>
            <Select onValueChange={v => setValue('event_type', v)}>
              <SelectTrigger><SelectValue placeholder="Select type..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="autopsy_finding">Autopsy Finding</SelectItem>
                <SelectItem value="digital_evidence">Digital Evidence</SelectItem>
                <SelectItem value="witness_statement">Witness Statement</SelectItem>
                <SelectItem value="cctv_footage">CCTV Footage</SelectItem>
                <SelectItem value="gps_data">GPS Data</SelectItem>
                <SelectItem value="call_log">Call Log</SelectItem>
                <SelectItem value="investigation_action">Investigation Action</SelectItem>
                <SelectItem value="ai_inference">AI Inference</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Title *</Label>
            <Input placeholder="Brief event title" {...register('title')} />
          </div>

          <div className="space-y-1.5">
            <Label>Description *</Label>
            <Textarea placeholder="Detailed description of the event..." rows={3} {...register('description')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Event Date & Time *</Label>
              <Input type="datetime-local" {...register('event_time')} />
            </div>
            <div className="space-y-1.5">
              <Label>Source *</Label>
              <Input placeholder="e.g. CCTV Camera 3" {...register('source')} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Input placeholder="e.g. Main Street" {...register('location')} />
            </div>
            <div className="space-y-1.5">
              <Label>Confidence (0-1)</Label>
              <Input type="number" step="0.1" defaultValue="1.0" {...register('confidence')} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { reset(); onClose(); }}>Cancel</Button>
            <Button type="submit" loading={mutation.isPending} className="bg-indigo-600 hover:bg-indigo-700">Add Event</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
