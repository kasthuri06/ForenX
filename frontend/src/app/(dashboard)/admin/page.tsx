'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Users, Activity, Shield, RefreshCw, UserCheck, UserX, Settings, ClipboardList } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { apiClient } from '@/lib/api';
import { formatDateTime, getRoleLabel } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

export default function AdminPage() {
  const { user } = useAuthStore();
  const router = useRouter();

  if (user?.role !== 'administrator') {
    return (
      <DashboardLayout title="Access Denied">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Shield className="w-16 h-16 mx-auto text-red-400/30 mb-4" />
            <h3 className="text-lg font-semibold">Access Denied</h3>
            <p className="text-muted-foreground text-sm mt-1">Administrator role required</p>
            <Button onClick={() => router.push('/dashboard')} className="mt-4" variant="outline">Back to Dashboard</Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Admin Panel">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Administration</h2>
          <p className="text-muted-foreground text-sm">Manage users, roles, and system settings</p>
        </div>

        <AdminStats />

        <Tabs defaultValue="users">
          <TabsList>
            <TabsTrigger value="users"><Users className="w-4 h-4 mr-2" />Users</TabsTrigger>
            <TabsTrigger value="audit"><ClipboardList className="w-4 h-4 mr-2" />Audit Logs</TabsTrigger>
          </TabsList>
          <TabsContent value="users" className="mt-4"><UsersTable /></TabsContent>
          <TabsContent value="audit" className="mt-4"><AuditLogsTable /></TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}

function AdminStats() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-stats'], queryFn: () => apiClient.getAdminStats() });

  if (isLoading) return <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div>;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[
        { label: 'Total Users', value: data?.total_users, icon: Users, color: 'text-indigo-400 bg-indigo-500/10' },
        { label: 'Active Users', value: data?.active_users, icon: UserCheck, color: 'text-green-400 bg-green-500/10' },
        { label: 'Total Cases', value: data?.total_cases, icon: Activity, color: 'text-blue-400 bg-blue-500/10' },
        { label: 'AI Analyses', value: data?.total_ai_analyses, icon: Shield, color: 'text-purple-400 bg-purple-500/10' },
      ].map(stat => (
        <Card key={stat.label}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center flex-shrink-0`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stat.value ?? '—'}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function UsersTable() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search, roleFilter, page],
    queryFn: () => apiClient.listUsers({ page, page_size: 20, search: search || undefined, role: roleFilter || undefined }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Record<string, unknown> }) => apiClient.updateUser(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); toast.success('User updated'); },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Update failed'),
  });

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <Input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs" />
        <Select value={roleFilter} onValueChange={v => setRoleFilter(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Filter by role" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="administrator">Administrator</SelectItem>
            <SelectItem value="investigator">Investigator</SelectItem>
            <SelectItem value="forensic_expert">Forensic Expert</SelectItem>
            <SelectItem value="readonly_reviewer">Read-only Reviewer</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 font-medium">User</th>
                <th className="text-left p-3 font-medium hidden sm:table-cell">Role</th>
                <th className="text-left p-3 font-medium hidden md:table-cell">Department</th>
                <th className="text-left p-3 font-medium">Status</th>
                <th className="text-right p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.users.map((u: any, i: number) => (
                <tr key={u.id} className={`border-t ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {u.full_name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <p className="font-medium">{u.full_name}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 hidden sm:table-cell">
                    <Select defaultValue={u.role} onValueChange={role => updateMutation.mutate({ id: u.id, updates: { role } })}>
                      <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="administrator">Administrator</SelectItem>
                        <SelectItem value="investigator">Investigator</SelectItem>
                        <SelectItem value="forensic_expert">Forensic Expert</SelectItem>
                        <SelectItem value="readonly_reviewer">Read-only Reviewer</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="p-3 text-muted-foreground hidden md:table-cell">{u.department || '—'}</td>
                  <td className="p-3">
                    <Badge variant={u.is_active ? 'success' : 'danger'}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="p-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className={u.is_active ? 'text-red-400 border-red-500/20' : 'text-green-400 border-green-500/20'}
                      onClick={() => updateMutation.mutate({ id: u.id, updates: { is_active: !u.is_active } })}
                    >
                      {u.is_active ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > 20 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
          <span className="text-sm text-muted-foreground">Page {page}</span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={data.users.length < 20}>Next</Button>
        </div>
      )}
    </div>
  );
}

function AuditLogsTable() {
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, actionFilter],
    queryFn: () => apiClient.getAuditLogs({ page, page_size: 50, action: actionFilter || undefined }),
  });

  const actionColors: Record<string, string> = {
    LOGIN: 'text-green-400', LOGOUT: 'text-slate-400',
    CREATE_CASE: 'text-blue-400', DELETE_CASE: 'text-red-400',
    UPLOAD_EVIDENCE: 'text-purple-400', UPLOAD_AUTOPSY_REPORT: 'text-indigo-400',
    DETECT_ANOMALIES: 'text-orange-400', CALCULATE_RISK_SCORE: 'text-yellow-400',
    GENERATE_REPORT: 'text-teal-400', UPDATE_USER: 'text-cyan-400',
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <Input placeholder="Filter by action..." value={actionFilter} onChange={e => setActionFilter(e.target.value)} className="max-w-xs" />
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(10)].map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 font-medium">Action</th>
                <th className="text-left p-3 font-medium hidden sm:table-cell">User</th>
                <th className="text-left p-3 font-medium hidden md:table-cell">Resource</th>
                <th className="text-left p-3 font-medium hidden lg:table-cell">Details</th>
                <th className="text-left p-3 font-medium">Time</th>
              </tr>
            </thead>
            <tbody>
              {data?.logs.map((log: any, i: number) => (
                <tr key={log.id} className={`border-t ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
                  <td className="p-3">
                    <span className={`font-mono text-xs font-medium ${actionColors[log.action] || 'text-muted-foreground'}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3 hidden sm:table-cell text-muted-foreground text-xs">{log.username}</td>
                  <td className="p-3 hidden md:table-cell text-xs capitalize">
                    {log.resource_type} {log.resource_id ? `· ${log.resource_id.slice(0, 8)}…` : ''}
                  </td>
                  <td className="p-3 hidden lg:table-cell text-xs text-muted-foreground max-w-xs truncate">{log.details || '—'}</td>
                  <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(log.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > 50 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
          <span className="text-sm text-muted-foreground">Page {page} of {data.total_pages}</span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= data.total_pages}>Next</Button>
        </div>
      )}
    </div>
  );
}
