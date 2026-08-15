'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  FolderOpen, Clock, CheckCircle, AlertTriangle,
  Plus, ArrowRight, Shield, ChevronRight
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CaseStatusChart } from '@/components/charts/case-status-chart';
import { apiClient } from '@/lib/api';
import { formatRelativeTime, getPriorityColor, getStatusColor, getStatusLabel } from '@/lib/utils';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { useState } from 'react';
import { CreateCaseDialog } from '@/components/cases/create-case-dialog';
import type { Case } from '@/types';

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  title, value, icon: Icon, subtitle, delay, accent
}: {
  title: string;
  value: number | string;
  icon: any;
  subtitle?: string;
  delay: number;
  accent?: 'amber' | 'green' | 'red' | 'default';
}) {
  const iconClass = {
    amber:   'text-amber-400',
    green:   'text-green-400',
    red:     'text-red-400',
    default: 'text-muted-foreground',
  }[accent ?? 'default'];

  const borderClass = {
    amber:   'border-amber-500/30',
    green:   'border-green-500/20',
    red:     'border-red-500/20',
    default: '',
  }[accent ?? 'default'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
    >
      <Card className={`${borderClass}`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest truncate">
                {title}
              </p>
              <p className="text-2xl font-bold mt-1 tabular-nums leading-none">{value}</p>
              {subtitle && (
                <p className="text-[11px] text-muted-foreground mt-1.5 leading-tight">{subtitle}</p>
              )}
            </div>
            <div className="p-2 rounded-lg bg-muted/60 flex-shrink-0">
              <Icon className={`w-4 h-4 ${iconClass}`} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Case Row ─────────────────────────────────────────────────────────────────
function CaseRow({ c, index }: { c: Case; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.15 + index * 0.04, duration: 0.25 }}
    >
      <Link href={`/cases/${c.id}`}>
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-md
          hover:bg-muted/60 border border-transparent hover:border-border
          transition-all cursor-pointer group">
          {/* Status dot */}
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
            c.status === 'active'       ? 'bg-green-400' :
            c.status === 'pending'      ? 'bg-amber-400' :
            c.status === 'under_review' ? 'bg-blue-400'  :
            c.status === 'rejected'     ? 'bg-red-400'   : 'bg-muted-foreground'
          }`} />

          {/* Main content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-muted-foreground">{c.case_number}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border ${getStatusColor(c.status)}`}>
                {getStatusLabel(c.status).toUpperCase()}
              </span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium border ${getPriorityColor(c.priority)}`}>
                {c.priority.toUpperCase()}
              </span>
            </div>
            <p className="text-sm font-medium text-foreground truncate mt-0.5
              group-hover:text-indigo-400 transition-colors">
              {c.title}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {formatRelativeTime(c.updated_at || c.created_at)}
            </p>
          </div>

          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50
            group-hover:text-indigo-400 flex-shrink-0 transition-colors" />
        </div>
      </Link>
    </motion.div>
  );
}

// ─── Review Row (for officer) ─────────────────────────────────────────────────
function ReviewRow({ c, index }: { c: Case; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.15 + index * 0.04 }}
    >
      <Link href={`/cases/${c.id}`}>
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-md
          hover:bg-muted/60 border border-transparent hover:border-border
          transition-all cursor-pointer group">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-muted-foreground">{c.case_number}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium border ${getPriorityColor(c.priority)}`}>
                {c.priority.toUpperCase()}
              </span>
            </div>
            <p className="text-sm font-medium truncate mt-0.5 group-hover:text-indigo-400 transition-colors">
              {c.title}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {c.created_by_name && `${c.created_by_name} · `}
              {c.submitted_at ? formatRelativeTime(c.submitted_at) : formatRelativeTime(c.created_at)}
            </p>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 group-hover:text-indigo-400 flex-shrink-0 transition-colors" />
        </div>
      </Link>
    </motion.div>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function LoadingSkeleton() {
  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-5">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 h-64 rounded-lg bg-muted animate-pulse" />
          <div className="h-64 rounded-lg bg-muted animate-pulse" />
        </div>
      </div>
    </DashboardLayout>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuthStore();
  const [createOpen, setCreateOpen] = useState(false);

  const isOfficer = user?.role === 'forensic_officer' || user?.role === 'administrator';
  const isInvestigator = user?.role === 'investigator';

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => apiClient.getDashboardStats(),
    refetchInterval: 30000,
  });

  if (isLoading) return <LoadingSkeleton />;
  const s = stats!;

  // Build status distribution for chart
  const statusDist = {
    pending:      s.pending_cases      ?? 0,
    under_review: s.under_review_cases ?? 0,
    active:       s.active_cases       ?? 0,
    closed:       s.closed_cases       ?? 0,
    rejected:     s.rejected_cases     ?? 0,
  };

  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-5">

        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-foreground">
              {isOfficer ? 'Forensic Officer Dashboard' : 'Investigator Dashboard'}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Welcome back, <span className="text-foreground font-medium">{user?.full_name}</span>
            </p>
          </div>
          {isInvestigator && (
            <Button
              onClick={() => setCreateOpen(true)}
              size="sm"
              className="bg-indigo-600 hover:bg-indigo-500 text-white flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Create New Case
            </Button>
          )}
        </div>

        {/* ── FORENSIC OFFICER VIEW ── */}
        {isOfficer && (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard
                title="Awaiting Approval"
                value={s.pending_approval_count ?? 0}
                icon={Clock}
                subtitle="Cases under review"
                delay={0}
                accent={s.pending_approval_count > 0 ? 'amber' : 'default'}
              />
              <StatCard title="Active Cases"  value={s.active_cases}  icon={CheckCircle} subtitle="Approved & active"  delay={0.05} accent="green" />
              <StatCard title="Total Cases"   value={s.total_cases}   icon={FolderOpen}  subtitle="All cases"          delay={0.1}  />
              <StatCard title="Closed Cases"  value={s.closed_cases}  icon={Shield}      subtitle="Resolved"           delay={0.15} />
            </div>

            {/* Two-column: review queue + status chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Review queue */}
              <motion.div
                className="lg:col-span-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="h-full">
                  <CardHeader className="flex flex-row items-center justify-between py-3 px-4 border-b border-border">
                    <CardTitle className="text-sm font-semibold">Cases Awaiting Review</CardTitle>
                    <Link href="/cases?status=under_review">
                      <Button variant="ghost" size="sm" className="text-xs h-7 text-muted-foreground hover:text-foreground">
                        View all <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    </Link>
                  </CardHeader>
                  <CardContent className="p-2">
                    {s.pending_review_cases?.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-20" />
                        <p className="text-sm">No cases awaiting review</p>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {s.pending_review_cases?.map((c, i) => (
                          <ReviewRow key={c.id} c={c} index={i} />
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Status chart */}
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                <Card className="h-full">
                  <CardHeader className="py-3 px-4 border-b border-border">
                    <CardTitle className="text-sm font-semibold">Case Status</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <CaseStatusChart data={statusDist} />
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </>
        )}

        {/* ── INVESTIGATOR VIEW ── */}
        {!isOfficer && (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard
                title="Total Cases"
                value={s.total_cases}
                icon={FolderOpen}
                subtitle="All my cases"
                delay={0}
              />
              <StatCard
                title="Pending Review"
                value={s.pending_cases ?? 0}
                icon={Clock}
                subtitle="Awaiting forensic officer"
                delay={0.05}
                accent={(s.pending_cases ?? 0) > 0 ? 'amber' : 'default'}
              />
              <StatCard
                title="Active Cases"
                value={s.active_cases}
                icon={CheckCircle}
                subtitle="Approved & active"
                delay={0.1}
                accent={s.active_cases > 0 ? 'green' : 'default'}
              />
              <StatCard
                title="Needs Attention"
                value={s.unresolved_anomalies}
                icon={AlertTriangle}
                subtitle="Unresolved findings"
                delay={0.15}
                accent={s.unresolved_anomalies > 0 ? 'red' : 'default'}
              />
            </div>

            {/* Two-column: recent cases + status chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Recent cases — 2/3 width */}
              <motion.div
                className="lg:col-span-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="h-full">
                  <CardHeader className="flex flex-row items-center justify-between py-3 px-4 border-b border-border">
                    <CardTitle className="text-sm font-semibold">Recent Cases</CardTitle>
                    <Link href="/cases">
                      <Button variant="ghost" size="sm" className="text-xs h-7 text-muted-foreground hover:text-foreground">
                        All Cases <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    </Link>
                  </CardHeader>
                  <CardContent className="p-2">
                    {s.recent_cases.length === 0 ? (
                      <div className="text-center py-10 text-muted-foreground">
                        <FolderOpen className="w-8 h-8 mx-auto mb-2 opacity-20" />
                        <p className="text-sm">No cases yet</p>
                        <Button
                          onClick={() => setCreateOpen(true)}
                          variant="outline" size="sm" className="mt-3 text-xs"
                        >
                          <Plus className="w-3 h-3 mr-1" /> Create your first case
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {s.recent_cases.map((c, i) => (
                          <CaseRow key={c.id} c={c} index={i} />
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Case status chart — 1/3 width */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <Card className="h-full">
                  <CardHeader className="py-3 px-4 border-b border-border">
                    <CardTitle className="text-sm font-semibold">Case Status</CardTitle>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Distribution across {s.total_cases} cases</p>
                  </CardHeader>
                  <CardContent className="p-4">
                    <CaseStatusChart data={statusDist} />
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </>
        )}

        {/* ── Disclaimer ── */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          <div className="flex items-start gap-2 p-3 rounded-md border border-border/60 bg-muted/20">
            <span className="text-muted-foreground/60 text-xs mt-0.5 flex-shrink-0">ℹ</span>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              <strong className="text-muted-foreground/90">ForenX</strong> is an investigation support tool only.
              All AI-generated findings must be verified by licensed forensic experts before any official determination.
            </p>
          </div>
        </motion.div>

      </div>

      <CreateCaseDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </DashboardLayout>
  );
}
