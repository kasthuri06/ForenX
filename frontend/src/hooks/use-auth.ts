import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import toast from 'react-hot-toast';

export function useLogin() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  return useMutation({
    mutationFn: ({ username, password }: { username: string; password: string }) =>
      apiClient.login(username, password),
    onSuccess: (data) => {
      setAuth(data.user, data.access_token, data.refresh_token);
      toast.success(`Welcome back, ${data.user.full_name}!`);
      router.push('/dashboard');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.detail || 'Invalid credentials';
      toast.error(msg);
    },
  });
}

export function useLogout() {
  const router = useRouter();
  const { clearAuth } = useAuthStore();

  return useMutation({
    mutationFn: () => apiClient.logout(),
    onSuccess: () => {
      clearAuth();
      router.push('/login');
      toast.success('Logged out successfully');
    },
    onError: () => {
      clearAuth();
      router.push('/login');
    },
  });
}

export function useRegister() {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: Parameters<typeof apiClient.register>[0]) =>
      apiClient.register(data),
    onSuccess: () => {
      toast.success('Account created! Please sign in.');
      router.push('/login');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.detail || 'Registration failed';
      toast.error(Array.isArray(msg) ? msg[0]?.msg || 'Registration failed' : msg);
    },
  });
}
