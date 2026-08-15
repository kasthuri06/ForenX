'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

const schema = z.object({
  full_name: z.string().min(2),
  department: z.string().optional(),
  badge_number: z.string().optional(),
  role: z.string(),
  is_active: z.boolean(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  user: any;
}

export function UserEditForm({ open, onClose, user }: Props) {
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: user?.full_name ?? '',
      department: user?.department ?? '',
      badge_number: user?.badge_number ?? '',
      role: user?.role ?? 'readonly_reviewer',
      is_active: user?.is_active ?? true,
    },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await apiClient.updateUser(user.id, data);
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User updated');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit User: {user?.username}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Full Name</Label>
            <Input {...register('full_name')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Input {...register('department')} />
            </div>
            <div className="space-y-1.5">
              <Label>Badge Number</Label>
              <Input {...register('badge_number')} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <Select defaultValue={user?.role} onValueChange={v => setValue('role', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="administrator">Administrator</SelectItem>
                <SelectItem value="investigator">Investigator</SelectItem>
                <SelectItem value="forensic_expert">Forensic Expert</SelectItem>
                <SelectItem value="readonly_reviewer">Read-only Reviewer</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={loading} className="bg-indigo-600 hover:bg-indigo-700">
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
