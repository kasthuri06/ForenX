'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { FileText, Download, Loader2, RefreshCw, FilePlus } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { formatDateTime, formatFileSize } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Report } from '@/types';

function ReportsPageInner() {
  const searchParams = useSearchParams();
  const [caseId, setCaseId] = useState(searchParams.get('case') || '');
  const qc = useQueryClient();

  const { data: cases } = useQuery({ queryKey: ['cases-dropdown'], queryFn: () => apiClient.listCases({ page_size: 100 }) });
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['reports', caseId],
    queryFn: () => apiClient.listReports(caseId),
    enabled: !!caseId,
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.client.post(`/reports/case/${caseId}/generate-sync`);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reports', caseId] });
      toast.success('Report generated successfully');
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Report generation failed'),
  });

  const reports: Report[] = data?.reports || [];

  return (
    <DashboardLayout title="Reports">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Investigation Reports</h2>
            <p className="text-muted-foreground text-sm">Generate professional PDF reports for cases</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={() => refetch()} title="Refresh">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => generateMutation.mutate()}
              disabled={!caseId || generateMutation.isPending}
              loading={generateMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              <FilePlus className="w-4 h-4 mr-2" />Generate Report
            </Button>
          </div>
        </div>

        <Select value={caseId} onValueChange={setCaseId}>
          <SelectTrigger className="w-full sm:w-80">
            <SelectValue placeholder="Select a case..." />
          </SelectTrigger>
          <SelectContent>
            {cases?.cases.map(c => (
              <SelectItem key={c.id} value={c.id}>{c.case_number} — {c.title.slice(0, 35)}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Report includes info */}
        <Card className="border-indigo-500/20 bg-indigo-500/5">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-indigo-400 mb-2">What's included in the report</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-muted-foreground">
              {['Case Summary', 'Victim Information', 'Evidence Inventory', 'Autopsy Findings',
                'Timeline', 'Risk Assessment', 'Anomalies', 'Recommendations'].map(s => (
                <span key={s} className="flex items-center gap-1">
                  <span className="text-green-400">✓</span> {s}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        {!caseId ? (
          <div className="text-center py-20 text-muted-foreground">
            <FileText className="w-16 h-16 mx-auto opacity-20 mb-4" />
            <p>Select a case to manage reports</p>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
        ) : reports.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground border border-dashed rounded-lg">
            <FileText className="w-12 h-12 mx-auto opacity-20 mb-3" />
            <p className="text-sm">No reports generated yet</p>
            <Button
              onClick={() => generateMutation.mutate()}
              loading={generateMutation.isPending}
              className="mt-4 bg-indigo-600 hover:bg-indigo-700"
              size="sm"
            >
              Generate First Report
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report, i) => (
              <motion.div key={report.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <ReportCard report={report} downloadUrl={apiClient.downloadReport(report.id)} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function ReportCard({ report, downloadUrl }: { report: Report; downloadUrl: string }) {
  return (
    <Card className="hover:border-indigo-500/30 transition-all">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-red-400" />
            </div>
            <div className="overflow-hidden">
              <p className="font-medium truncate">{report.title}</p>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xs text-muted-foreground">{report.file_name}</span>
                {report.file_size && (
                  <span className="text-xs text-muted-foreground">{formatFileSize(report.file_size)}</span>
                )}
                <Badge variant={report.status === 'completed' ? 'success' : report.status === 'failed' ? 'danger' : 'warning'}>
                  {report.status}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{formatDateTime(report.created_at)}</p>

              {/* Sections included */}
              <div className="flex flex-wrap gap-1 mt-2">
                {(report.metadata?.sections as string[] || []).slice(0, 4).map((s: string) => (
                  <span key={s} className="text-xs px-1.5 py-0.5 rounded bg-muted capitalize">{s.replace(/_/g, ' ')}</span>
                ))}
              </div>
            </div>
          </div>

          {report.status === 'completed' && (
            <a href={downloadUrl} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm" className="flex-shrink-0">
                <Download className="w-4 h-4 mr-2" />Download PDF
              </Button>
            </a>
          )}
          {report.status === 'generating' && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />Generating...
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={
      <DashboardLayout title="Reports">
        <div className="space-y-3">
          {[...Array(3)].map((_,i)=><Skeleton key={i} className="h-24"/>)}
        </div>
      </DashboardLayout>
    }>
      <ReportsPageInner />
    </Suspense>
  );
}
