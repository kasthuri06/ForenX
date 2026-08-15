'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateCase } from '@/hooks/use-cases';

const schema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  victim_full_name: z.string().optional(),
  victim_age: z.string().optional(),
  victim_gender: z.string().optional(),
  incident_address: z.string().optional(),
  incident_date: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props { open: boolean; onClose: () => void; }

export function CreateCaseDialog({ open, onClose }: Props) {
  const createCase = useCreateCase();
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'medium' },
  });

  const onSubmit = async (data: FormData) => {
    const payload: any = {
      title: data.title,
      description: data.description,
      priority: data.priority,
    };
    if (data.victim_full_name || data.victim_age || data.victim_gender) {
      payload.victim_info = {
        full_name: data.victim_full_name || undefined,
        age: data.victim_age ? parseInt(data.victim_age) : undefined,
        gender: data.victim_gender || undefined,
      };
    }
    if (data.incident_address) {
      payload.incident_location = { address: data.incident_address };
    }
    if (data.incident_date) {
      payload.incident_date = new Date(data.incident_date).toISOString();
    }
    await createCase.mutateAsync(payload);
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) { reset(); onClose(); } }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Case</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <Label>Case Title *</Label>
              <Input placeholder="e.g. Suspicious Death at 123 Main St" {...register('title')} />
              {errors.title && <p className="text-red-500 text-xs">{errors.title.message}</p>}
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label>Description *</Label>
              <Textarea placeholder="Detailed description of the case..." rows={3} {...register('description')} />
              {errors.description && <p className="text-red-500 text-xs">{errors.description.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Priority *</Label>
              <Select defaultValue="medium" onValueChange={v => setValue('priority', v as any)}>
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
              <Label>Incident Date</Label>
              <Input type="datetime-local" {...register('incident_date')} />
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="text-sm font-medium text-muted-foreground mb-3">Victim Information (Optional)</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input placeholder="John Doe" {...register('victim_full_name')} />
              </div>
              <div className="space-y-1.5">
                <Label>Age</Label>
                <Input type="number" placeholder="35" {...register('victim_age')} />
              </div>
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select onValueChange={v => setValue('victim_gender', v)}>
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
            <Label>Incident Location</Label>
            <Input placeholder="123 Main St, City, State" {...register('incident_address')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { reset(); onClose(); }}>Cancel</Button>
            <Button type="submit" loading={createCase.isPending} className="bg-indigo-600 hover:bg-indigo-700">
              Create Case
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
