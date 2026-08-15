'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, FolderOpen, Calendar, User, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { CreateCaseDialog } from '@/components/cases/create-case-dialog';
import { useCases } from '@/hooks/use-cases';
import { formatDate, getPriorityColor, getStatusColor, getStatusLabel } from '@/lib/utils';
import type { Case } from '@/types';

export default function CasesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading } = useCases({ page, page_size: 20, search: search || undefined, status: status || undefined, priority: priority || undefined });

  return (
    <DashboardLayout title="Case Management">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Cases</h2>
            <p className="text-muted-foreground text-sm mt-1">{data?.total ?? 0} total cases</p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="bg-indigo-600 hover:bg-indigo-700">
            <Plus className="w-4 h-4 mr-2" /> New Case
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title, case number..."
                  value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1); }}
                  className="pl-9"
                />
              </div>
              <Select value={status} onValueChange={v => { setStatus(v === 'all' ? '' : v); setPage(1); }}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="under_review">Under Review</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priority} onValueChange={v => { setPriority(v === 'all' ? '' : v); setPage(1); }}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Cases List */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        ) : data?.cases.length === 0 ? (
          <div className="text-center py-20">
            <FolderOpen className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold text-muted-foreground">No cases found</h3>
            <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters or create a new case</p>
            <Button onClick={() => setCreateOpen(true)} className="mt-4 bg-indigo-600 hover:bg-indigo-700">
              <Plus className="w-4 h-4 mr-2" /> Create First Case
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {data?.cases.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <CaseRow case={c} />
              </motion.div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
            <span className="text-sm text-muted-foreground">Page {page} of {data.total_pages}</span>
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(data.total_pages, p + 1))} disabled={page === data.total_pages}>Next</Button>
          </div>
        )}
      </div>

      <CreateCaseDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </DashboardLayout>
  );
}

function CaseRow({ case: c }: { case: Case }) {
  return (
    <Link href={`/cases/${c.id}`}>
      <Card className="hover:border-indigo-500/40 transition-all cursor-pointer group">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4 overflow-hidden">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-600/20 transition-colors">
                <FolderOpen className="w-5 h-5 text-indigo-400" />
              </div>
              <div className="overflow-hidden">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono text-muted-foreground">{c.case_number}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${getPriorityColor(c.priority)}`}>{c.priority}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${getStatusColor(c.status)}`}>{getStatusLabel(c.status)}</span>
                </div>
                <h3 className="font-semibold mt-1 truncate group-hover:text-indigo-400 transition-colors">{c.title}</h3>
                <p className="text-sm text-muted-foreground truncate mt-0.5">{c.description}</p>
                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                  {c.assigned_investigator_name && (
                    <span className="flex items-center gap-1"><User className="w-3 h-3" />{c.assigned_investigator_name}</span>
                  )}
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(c.created_at)}</span>
                  <span>{c.evidence_count} evidence</span>
                  {c.risk_score !== undefined && c.risk_score !== null && (
                    <span className="text-orange-400">Risk: {c.risk_score.toFixed(0)}/100</span>
                  )}
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-indigo-400 flex-shrink-0 mt-2 transition-colors" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
