'use client';

import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/store/auth.store';
import { User, Mail, Shield, Building, Badge } from 'lucide-react';

export default function ProfilePage() {
  const { user } = useAuthStore();

  if (!user) return null;

  return (
    <DashboardLayout title="Profile">
      <div className="max-w-lg space-y-5">
        <h1 className="text-xl font-semibold">Profile</h1>
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center text-white text-lg font-bold">
                {user.full_name.charAt(0).toUpperCase()}
              </div>
              <div>
                <CardTitle className="text-base">{user.full_name}</CardTitle>
                <p className="text-xs text-muted-foreground capitalize">{user.role?.replace('_', ' ')}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <dt className="text-muted-foreground w-24">Username</dt>
                <dd className="font-medium">{user.username}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <dt className="text-muted-foreground w-24">Email</dt>
                <dd className="font-medium">{user.email}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-muted-foreground" />
                <dt className="text-muted-foreground w-24">Role</dt>
                <dd className="font-medium capitalize">{user.role?.replace('_', ' ')}</dd>
              </div>
              {user.department && (
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-muted-foreground" />
                  <dt className="text-muted-foreground w-24">Department</dt>
                  <dd className="font-medium">{user.department}</dd>
                </div>
              )}
              {user.badge_number && (
                <div className="flex items-center gap-2">
                  <Badge className="w-4 h-4 text-muted-foreground" />
                  <dt className="text-muted-foreground w-24">Badge</dt>
                  <dd className="font-medium">{user.badge_number}</dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
