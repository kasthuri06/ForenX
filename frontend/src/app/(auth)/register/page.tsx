'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ForenXLogo } from '@/components/brand/forenx-logo';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

const registerSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, underscores'),
  email: z.string().email('Invalid email'),
  full_name: z.string().min(2, 'Full name required'),
  password: z.string().min(8).regex(/[A-Z]/, 'Must contain uppercase').regex(/[0-9]/, 'Must contain number'),
  confirm_password: z.string(),
  role: z.string(),
  department: z.string().optional(),
  badge_number: z.string().optional(),
}).refine(d => d.password === d.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'readonly_reviewer' },
  });

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      const { confirm_password, ...payload } = data;
      await apiClient.register(payload);
      toast.success('Account created! Please sign in.');
      router.push('/login');
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Registration failed';
      toast.error(Array.isArray(msg) ? msg[0]?.msg || 'Registration failed' : msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <div className="flex justify-center mb-6">
          <ForenXLogo size={44} showText />
        </div>

        <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-sm shadow-2xl">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-slate-300">Username *</Label>
                  <Input placeholder="john_doe" className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500" {...register('username')} />
                  {errors.username && <p className="text-red-400 text-xs">{errors.username.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-slate-300">Full Name *</Label>
                  <Input placeholder="John Doe" className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500" {...register('full_name')} />
                  {errors.full_name && <p className="text-red-400 text-xs">{errors.full_name.message}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300">Email *</Label>
                <Input type="email" placeholder="john@agency.gov" className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500" {...register('email')} />
                {errors.email && <p className="text-red-400 text-xs">{errors.email.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-slate-300">Password *</Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min 8 chars, 1 uppercase, 1 number"
                      className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 pr-10"
                      {...register('password')}
                    />
                    <button type="button" onClick={() => setShowPassword(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-red-400 text-xs">{errors.password.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-slate-300">Confirm Password *</Label>
                  <Input type="password" placeholder="Repeat password" className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500" {...register('confirm_password')} />
                  {errors.confirm_password && <p className="text-red-400 text-xs">{errors.confirm_password.message}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300">Role *</Label>
                <Select defaultValue="readonly_reviewer" onValueChange={v => setValue('role', v)}>
                  <SelectTrigger className="bg-slate-800/50 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="readonly_reviewer" className="text-slate-300">Read-only Reviewer</SelectItem>
                    <SelectItem value="investigator" className="text-slate-300">Investigator</SelectItem>
                    <SelectItem value="forensic_officer" className="text-slate-300">Forensic Officer</SelectItem>
                    <SelectItem value="forensic_expert" className="text-slate-300">Forensic Expert</SelectItem>
                    <SelectItem value="administrator" className="text-slate-300">Administrator</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-slate-300">Department</Label>
                  <Input placeholder="Forensics Division" className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500" {...register('department')} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-slate-300">Badge Number</Label>
                  <Input placeholder="FD-1234" className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500" {...register('badge_number')} />
                </div>
              </div>

              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold h-11 mt-2" loading={isLoading}>
                Create Account
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-800 text-center">
              <p className="text-sm text-slate-500">
                Already have an account?{' '}
                <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign in</Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
