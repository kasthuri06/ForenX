'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUpdateCase } from '@/hooks/use-cases';
import type { Case } from '@/types';

const schema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  status: z.enum(['open', 'active', 'pending_review', 'closed', 'archived']).optional(),
  victim_full_name: z.string().optional(),
  victim_age: z.string().optional(),
  victim_gender: z.string().optional(),
  incident_address: z.string().optional(),
});

type FormData = z.infer<typeof schema>;
interface Props { open: boolean; onClose: () => void; caseData: Case; }

export function EditCaseDialog({ open, onClose, caseData }: Props) {
  const updateCase = useUpdateCase();
  const { register, handleSubmit, setValue, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (caseData && open) {
      reset({
        title: caseData.title,
        description: caseData.description,
        priority: caseData.priority,
        status: caseData.status,
        victim_full_name: caseData.victim_info?.full_name || '',
        victim_age: caseData.victim_info?.age?.toString() || '',
        victim_gender: caseData.victim_info?.gender || '',
        incident_address: caseData.incident_location?.address || '',
      });
    }
  }, [caseData, open, reset]);

  const onSubmit = async (data: FormData) => {
    const payload: any = {};
    if (data.title) payload.title = data.title;
    if (data.description) payload.description = data.description;
    if (data.priority) payload.priority = data.priority;
    if (data.status) payload.status = data.status;
    if (data.victim_full_name || data.victim_age || data.victim_gender) {
      payload.victim_info = {
        ...(caseData.victim_info || {}),
        full_name: data.victim_full_name,
        age: data.victim_age ? parseInt(data.victim_age) : undefined,
        gender: data.victim_gender,
      };
    }
    if (data.incident_address) {
      payload.incident_location = { ...(caseData.incident_location || {}), address: data.incident_address };
    }
    await updateCase.mutateAsync({ id: caseData.id, data: payload });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit Case</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input {...register('title')} />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={3} {...register('description')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select defaultValue={caseData.priority} onValueChange={v => setValue('priority', v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select defaultValue={caseData.status} onValueChange={v => setValue('status', v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="pending_review">Pending Review</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="border-t pt-4">
            <p className="text-sm font-medium text-muted-foreground mb-3">Victim Information</p>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5"><Label>Full Name</Label><Input {...register('victim_full_name')} /></div>
              <div className="space-y-1.5"><Label>Age</Label><Input type="number" {...register('victim_age')} /></div>
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select defaultValue={caseData.victim_info?.gender || ''} onValueChange={v => setValue('victim_gender', v)}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Incident Address</Label>
            <Input {...register('incident_address')} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={updateCase.isPending} className="bg-indigo-600 hover:bg-indigo-700">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
