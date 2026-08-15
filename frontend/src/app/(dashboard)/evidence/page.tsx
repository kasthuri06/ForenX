'use client';

import { Suspense } from 'react';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Upload, Search, Trash2, Download, File, Image, FileText, FileSpreadsheet, Database } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { UploadEvidenceDialog } from '@/components/evidence/upload-evidence-dialog';
import { apiClient } from '@/lib/api';
import { formatDate, formatFileSize } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Evidence } from '@/types';

const TYPE_ICONS: Record<string, React.ElementType> = {
  pdf: File,
  image: Image,
  text: FileText,
  csv: FileSpreadsheet,
  cctv: Database,
  gps_log: Database,
  call_log: Database,
  mobile_metadata: Database,
};

const TYPE_COLORS: Record<string, string> = {
  pdf: 'text-red-400 bg-red-400/10',
  image: 'text-blue-400 bg-blue-400/10',
  text: 'text-green-400 bg-green-400/10',
  csv: 'text-yellow-400 bg-yellow-400/10',
  cctv: 'text-purple-400 bg-purple-400/10',
  gps_log: 'text-teal-400 bg-teal-400/10',
  call_log: 'text-indigo-400 bg-indigo-400/10',
  mobile_metadata: 'text-orange-400 bg-orange-400/10',
};

function EvidenceIcon({ type }: { type: string }) {
  const Icon = TYPE_ICONS[type] || File;
  return <Icon className="w-5 h-5" />;
}

function EvidencePageInner() {
  const searchParams = useSearchParams();
  const [caseId, setCaseId] = useState(searchParams.get('case') || '');
  const [search, setSearch] = useState('');
  const [evType, setEvType] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const qc = useQueryClient();

  const { data: casesData } = useQuery({
    queryKey: ['cases-dropdown'],
    queryFn: () => apiClient.listCases({ page_size: 100 }),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['evidence', caseId, search, evType],
    queryFn: () => apiClient.listEvidence(caseId, {
      search: search || undefined,
      evidence_type: evType || undefined,
    }),
    enabled: !!caseId,
  });

  const deleteEv = useMutation({
    mutationFn: (id: string) => apiClient.deleteEvidence(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['evidence'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Evidence deleted');
    },
    onError: () => toast.error('Failed to delete evidence'),
  });

  return (
    <DashboardLayout title="Evidence Management">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Evidence</h2>
            <p className="text-muted-foreground text-sm mt-1">
              {data?.total ?? 0} files
            </p>
          </div>
          <Button
            onClick={() => setUploadOpen(true)}
            disabled={!caseId}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            <Upload className="w-4 h-4 mr-2" />Upload Evidence
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Select value={caseId} onValueChange={setCaseId}>
                <SelectTrigger className="w-full sm:w-64">
                  <SelectValue placeholder="Select Case…" />
                </SelectTrigger>
                <SelectContent>
                  {casesData?.cases.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.case_number} — {c.title.slice(0, 28)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search evidence…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <Select value={evType} onValueChange={v => setEvType(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="image">Image</SelectItem>
                  <SelectItem value="text">Text</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="cctv">CCTV</SelectItem>
                  <SelectItem value="gps_log">GPS Log</SelectItem>
                  <SelectItem value="call_log">Call Log</SelectItem>
                  <SelectItem value="mobile_metadata">Mobile</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Content */}
        {!caseId ? (
          <div className="text-center py-20 text-muted-foreground">
            <File className="w-16 h-16 mx-auto opacity-20 mb-4" />
            <p>Select a case to view its evidence</p>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40" />)}
          </div>
        ) : data?.evidence.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground border border-dashed rounded-lg">
            <Upload className="w-12 h-12 mx-auto opacity-20 mb-4" />
            <p className="font-medium">No evidence uploaded yet</p>
            <Button
              onClick={() => setUploadOpen(true)}
              className="mt-4 bg-indigo-600 hover:bg-indigo-700"
            >
              Upload First Evidence
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data?.evidence.map((ev, i) => (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <EvidenceCard
                  ev={ev}
                  onDelete={() => deleteEv.mutate(ev.id)}
                  downloadUrl={apiClient.downloadEvidence(ev.id)}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {caseId && (
        <UploadEvidenceDialog
          open={uploadOpen}
          onClose={() => {
            setUploadOpen(false);
            qc.invalidateQueries({ queryKey: ['evidence', caseId] });
          }}
          caseId={caseId}
        />
      )}
    </DashboardLayout>
  );
}

function EvidenceCard({
  ev,
  onDelete,
  downloadUrl,
}: {
  ev: Evidence;
  onDelete: () => void;
  downloadUrl: string;
}) {
  const color = TYPE_COLORS[ev.evidence_type] || 'text-slate-400 bg-slate-400/10';

  return (
    <Card className="hover:border-indigo-500/30 transition-all group">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
            <EvidenceIcon type={ev.evidence_type} />
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="font-medium text-sm truncate">{ev.title}</p>
            <p className="text-xs text-muted-foreground truncate">{ev.file_name}</p>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs text-muted-foreground">{formatFileSize(ev.file_size)}</span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-muted capitalize">
                {ev.evidence_type.replace(/_/g, ' ')}
              </span>
              <span className={`text-xs px-1.5 py-0.5 rounded capitalize ${
                ev.status === 'analyzed'
                  ? 'bg-green-500/10 text-green-400'
                  : 'bg-muted text-muted-foreground'
              }`}>
                {ev.status}
              </span>
            </div>
            {ev.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {ev.tags.slice(0, 3).map(t => (
                  <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400">
                    {t}
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1.5">{formatDate(ev.created_at)}</p>
          </div>
        </div>

        <div className="flex gap-2 mt-3">
          <a href={downloadUrl} target="_blank" rel="noreferrer" className="flex-1">
            <Button variant="outline" size="sm" className="w-full text-xs">
              <Download className="w-3 h-3 mr-1" />Download
            </Button>
          </a>
          <Button
            variant="outline"
            size="sm"
            className="text-red-500 hover:text-red-600 border-red-500/20 hover:border-red-500/40"
            onClick={onDelete}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Wrap with Suspense for useSearchParams
export default function EvidencePage() {
  return (
    <Suspense fallback={
      <DashboardLayout title="Evidence Management">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      </DashboardLayout>
    }>
      <EvidencePageInner />
    </Suspense>
  );
}
