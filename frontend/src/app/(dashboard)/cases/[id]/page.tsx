'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Edit, Trash2, MapPin, User, Calendar, Tag,
  Upload, FileText, Brain, Clock, AlertTriangle, Shield,
  CheckCircle, XCircle, SendHorizonal, Plus, Download,
  RefreshCw, Loader2, File, StickyNote, Pencil, Trash
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useCase, useDeleteCase } from '@/hooks/use-cases';
import { EditCaseDialog } from '@/components/cases/edit-case-dialog';
import { formatDate, formatDateTime, formatRelativeTime, formatFileSize, getPriorityColor, getStatusColor, getStatusLabel, getRiskColor } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import toast from 'react-hot-toast';
import type { Evidence, AutopsyReport, Anomaly, RiskScore, Note } from '@/types';

// ─── Approval Banner ─────────────────────────────────────────────────────────
function ApprovalBanner({ caseData, onApprove, onReject, approving, rejecting }: any) {
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  return (
    <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-amber-300">Case Awaiting Your Review</p>
          <p className="text-xs text-amber-400/80 mt-0.5">
            Submitted {caseData.submitted_at ? formatRelativeTime(caseData.submitted_at) : 'recently'} by {caseData.created_by_name}
          </p>
          {!showRejectForm ? (
            <div className="flex gap-2 mt-3">
              <Button size="sm" onClick={onApprove} disabled={approving || rejecting}
                className="bg-green-700 hover:bg-green-600 text-white text-xs">
                {approving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <CheckCircle className="w-3 h-3 mr-1" />}
                Approve Case
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowRejectForm(true)} disabled={approving || rejecting}
                className="border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs">
                <XCircle className="w-3 h-3 mr-1" /> Reject
              </Button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="Provide rejection reason (required)..."
                className="w-full text-xs bg-background border border-border rounded p-2 resize-none h-20 focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => onReject(rejectReason)} disabled={!rejectReason.trim() || rejecting}
                  className="bg-red-700 hover:bg-red-600 text-white text-xs">
                  {rejecting ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                  Confirm Rejection
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowRejectForm(false)} className="text-xs">Cancel</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Submit Banner ────────────────────────────────────────────────────────────
function SubmitBanner({ onSubmit, submitting }: any) {
  return (
    <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-300">Case Ready for Review</p>
          <p className="text-xs text-blue-400/80 mt-0.5">Submit this case to the forensic officer for approval.</p>
        </div>
        <Button size="sm" onClick={onSubmit} disabled={submitting}
          className="bg-blue-700 hover:bg-blue-600 text-white text-xs flex-shrink-0">
          {submitting ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <SendHorizonal className="w-3 h-3 mr-1" />}
          Submit for Review
        </Button>
      </div>
    </div>
  );
}

// ─── Evidence Tab ─────────────────────────────────────────────────────────────
function EvidenceTab({ caseId, canEdit }: { caseId: string; canEdit: boolean }) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['evidence', caseId],
    queryFn: () => apiClient.listEvidence(caseId),
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const title = prompt('Evidence title:') || file.name;
    setUploading(true);
    try {
      await apiClient.uploadEvidence(caseId, file, title);
      toast.success('Evidence uploaded');
      qc.invalidateQueries({ queryKey: ['evidence', caseId] });
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex justify-end">
          <label className="cursor-pointer">
            <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
            <Button size="sm" variant="outline" disabled={uploading} asChild>
              <span>{uploading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Plus className="w-3 h-3 mr-1" />} Upload Evidence</span>
            </Button>
          </label>
        </div>
      )}
      {isLoading ? (
        <div className="space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : data?.evidence?.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <FileText className="w-8 h-8 mx-auto mb-2 opacity-20" />
          <p className="text-sm">No evidence uploaded yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data?.evidence?.map((ev: Evidence) => (
            <div key={ev.id} className="flex items-center justify-between p-3 rounded-md border border-border hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3 overflow-hidden">
                <File className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div className="overflow-hidden">
                  <p className="text-sm font-medium truncate">{ev.title}</p>
                  <p className="text-xs text-muted-foreground">{ev.evidence_type} · {formatFileSize(ev.file_size)} · {formatRelativeTime(ev.created_at)}</p>
                </div>
              </div>
              <a href={apiClient.downloadEvidence(ev.id)} target="_blank" rel="noreferrer">
                <Button variant="ghost" size="sm"><Download className="w-3 h-3" /></Button>
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Documents / Reports Tab ──────────────────────────────────────────────────
function DocumentsTab({ caseId, canEdit }: { caseId: string; canEdit: boolean }) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState<string | null>(null);

  const { data: reports, isLoading } = useQuery({
    queryKey: ['autopsy', caseId],
    queryFn: () => apiClient.listAutopsyReports(caseId),
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await apiClient.uploadAutopsyReport(caseId, file);
      toast.success('Report uploaded — analysis started');
      qc.invalidateQueries({ queryKey: ['autopsy', caseId] });
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const handleRefresh = (id: string) => {
    setAnalyzing(id);
    setTimeout(() => {
      qc.invalidateQueries({ queryKey: ['autopsy', caseId] });
      setAnalyzing(null);
    }, 1500);
  };

  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex justify-end">
          <label className="cursor-pointer">
            <input type="file" accept=".pdf,.txt" className="hidden" onChange={handleUpload} disabled={uploading} />
            <Button size="sm" variant="outline" disabled={uploading} asChild>
              <span>{uploading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Upload className="w-3 h-3 mr-1" />} Upload Report</span>
            </Button>
          </label>
        </div>
      )}
      {isLoading ? (
        <div className="space-y-2">{[...Array(2)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : reports?.reports?.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <FileText className="w-8 h-8 mx-auto mb-2 opacity-20" />
          <p className="text-sm">No reports uploaded yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {reports?.reports?.map((r: AutopsyReport) => (
            <div key={r.id} className="p-3 rounded-md border border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 overflow-hidden">
                  <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium truncate">{r.file_name}</p>
                    <p className="text-xs text-muted-foreground">{formatRelativeTime(r.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                    r.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                    r.status === 'processing' ? 'bg-blue-500/20 text-blue-400' :
                    r.status === 'failed' ? 'bg-red-500/20 text-red-400' : 'bg-muted text-muted-foreground'
                  }`}>{r.status}</span>
                  {r.status !== 'completed' && (
                    <Button variant="ghost" size="sm" onClick={() => handleRefresh(r.id)}>
                      <RefreshCw className={`w-3 h-3 ${analyzing === r.id ? 'animate-spin' : ''}`} />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Forensic Analysis Tab ────────────────────────────────────────────────────
function AnalysisTab({ caseId }: { caseId: string }) {
  const { data: reports } = useQuery({
    queryKey: ['autopsy', caseId],
    queryFn: () => apiClient.listAutopsyReports(caseId),
  });

  const completed = reports?.reports?.find((r: AutopsyReport) => r.status === 'completed');
  const analysis = completed?.analysis;

  if (!analysis) return (
    <div className="text-center py-12 text-muted-foreground">
      <Brain className="w-10 h-10 mx-auto mb-2 opacity-20" />
      <p className="text-sm">No completed analysis yet.</p>
      <p className="text-xs mt-1">Upload a report in the Documents tab to start AI analysis.</p>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Summary */}
      {analysis.summary && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">AI Summary</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed">{analysis.summary}</p>
            <p className="text-xs text-amber-400 mt-2">⚠ AI-generated — verify with licensed forensic pathologist</p>
          </CardContent>
        </Card>
      )}

      {/* Key Findings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">Cause of Death</CardTitle></CardHeader>
          <CardContent><p className="text-sm font-medium">{analysis.cause_of_death || 'Not determined'}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">Manner of Death</CardTitle></CardHeader>
          <CardContent><p className="text-sm font-medium capitalize">{analysis.manner_of_death || 'Not determined'}</p></CardContent>
        </Card>
        {analysis.pmi_estimate && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">Est. Time of Death (PMI)</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm font-medium">{analysis.pmi_estimate.min_hours}–{analysis.pmi_estimate.max_hours} hrs</p>
              <p className="text-xs text-muted-foreground">{analysis.pmi_estimate.explanation}</p>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">Confidence</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm font-medium">{Math.round((analysis.confidence_score || 0) * 100)}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Injuries */}
      {analysis.injury_patterns?.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Injury Patterns</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {analysis.injury_patterns.map((inj: any, i: number) => (
                <div key={i} className="p-2 rounded bg-muted/40 text-sm">
                  <span className="font-medium">{inj.location}</span> — {inj.type}: {inj.description}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Toxicology */}
      {analysis.toxicology_findings?.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Toxicology</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {analysis.toxicology_findings.map((t: any, i: number) => (
                <div key={i} className="flex justify-between items-start text-sm">
                  <span className="font-medium">{t.substance}</span>
                  <span className="text-muted-foreground text-right ml-4">{t.concentration || ''} {t.significance}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ─── Risk Tab ─────────────────────────────────────────────────────────────────
function RiskTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['risk', caseId],
    queryFn: async () => {
      const result = await apiClient.getRiskScore(caseId);
      // Backend returns {message: "..."} when no score exists — treat as null
      if (!result || (result as any).message) return null;
      return result as RiskScore;
    },
  });

  const calc = useMutation({
    mutationFn: () => apiClient.calculateRiskScore(caseId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['risk', caseId] }); toast.success('Risk score calculated'); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to calculate risk score'),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">AI-Assisted Case Risk Assessment</p>
        <Button size="sm" variant="outline" onClick={() => calc.mutate()} disabled={calc.isPending}>
          {calc.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <RefreshCw className="w-3 h-3 mr-1" />}
          {data ? 'Recalculate' : 'Calculate Risk'}
        </Button>
      </div>

      {isLoading ? <Skeleton className="h-32 w-full" /> : !data ? (
        <div className="text-center py-10 text-muted-foreground">
          <Shield className="w-8 h-8 mx-auto mb-2 opacity-20" />
          <p className="text-sm">No risk assessment yet.</p>
          <Button size="sm" variant="outline" className="mt-3" onClick={() => calc.mutate()} disabled={calc.isPending}>
            {calc.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
            Calculate Now
          </Button>
        </div>
      ) : (
        <>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className={`text-4xl font-bold tabular-nums ${getRiskColor(data.risk_level)}`}>
                  {Math.round(data.overall_score)}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">out of 100</p>
                  <span className={`text-sm font-semibold uppercase px-2 py-0.5 rounded ${getRiskColor(data.risk_level)}`}>
                    {data.risk_level}
                  </span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-3">{data.summary}</p>
              {data.recommendations?.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {data.recommendations.map((r: string, i: number) => (
                    <li key={i} className="text-xs text-muted-foreground flex gap-1.5">
                      <span className="text-muted-foreground/40 flex-shrink-0">•</span>{r}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          {data.factors?.map((f: any, i: number) => (
            <div key={i} className="p-3 rounded-md border border-border text-sm">
              <div className="flex justify-between">
                <span className="font-medium">{f.factor}</span>
                <span className="text-muted-foreground">+{f.contribution}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{f.explanation}</p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// ─── Anomalies Tab ────────────────────────────────────────────────────────────
function AnomaliesTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['anomalies', caseId],
    queryFn: async () => {
      const result = await apiClient.getAnomalies(caseId);
      return result;
    },
  });

  const detect = useMutation({
    mutationFn: () => apiClient.detectAnomalies(caseId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['anomalies', caseId] }); toast.success('Anomaly detection complete'); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Detection failed'),
  });

  const severityColor: Record<string, string> = {
    critical: 'text-red-400 border-red-500/30 bg-red-500/10',
    high:     'text-orange-400 border-orange-500/30 bg-orange-500/10',
    medium:   'text-amber-400 border-amber-500/30 bg-amber-500/10',
    low:      'text-green-400 border-green-500/30 bg-green-500/10',
  };

  const anomalies = data?.anomalies || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">Potential anomalies are AI-detected — not confirmed findings.</p>
        <Button size="sm" variant="outline" onClick={() => detect.mutate()} disabled={detect.isPending}>
          {detect.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <RefreshCw className="w-3 h-3 mr-1" />}
          {anomalies.length > 0 ? 'Re-detect' : 'Detect Anomalies'}
        </Button>
      </div>

      {isLoading ? <Skeleton className="h-32 w-full" /> : anomalies.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-20" />
          <p className="text-sm">No anomalies detected yet.</p>
          <Button size="sm" variant="outline" className="mt-3" onClick={() => detect.mutate()} disabled={detect.isPending}>
            {detect.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
            Detect Now
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {anomalies.map((a: Anomaly) => (
            <div key={a.id} className={`p-3 rounded-md border text-sm ${severityColor[a.severity] || 'border-border'}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{a.title}</p>
                <span className="text-xs uppercase font-semibold flex-shrink-0 opacity-80">{a.severity}</span>
              </div>
              <p className="text-xs mt-1 opacity-80">{a.description}</p>
              {a.explanation && <p className="text-xs mt-1 opacity-60 italic">{a.explanation}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Timeline Tab ─────────────────────────────────────────────────────────────
function TimelineTab({ caseId }: { caseId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['timeline', caseId],
    queryFn: () => apiClient.getTimelineEvents(caseId),
  });

  const events = data?.events || [];

  return (
    <div className="space-y-4">
      {isLoading ? <Skeleton className="h-48 w-full" /> : events.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <Clock className="w-8 h-8 mx-auto mb-2 opacity-20" />
          <p className="text-sm">No timeline events yet.</p>
          <p className="text-xs mt-1 opacity-60">Events are auto-generated from autopsy analysis and evidence correlation.</p>
        </div>
      ) : (
        <div className="relative pl-5 border-l border-border space-y-5">
          {events.map((e: any) => (
            <div key={e.id} className="relative">
              <div className="absolute -left-[21px] w-3 h-3 rounded-full bg-slate-600 border-2 border-background" />
              <p className="text-xs text-muted-foreground">{e.event_time ? formatDateTime(e.event_time) : 'Unknown time'}</p>
              <p className="text-sm font-medium mt-0.5">{e.title}</p>
              {e.description && <p className="text-xs text-muted-foreground mt-0.5">{e.description}</p>}
              <p className="text-xs text-muted-foreground/50 mt-0.5">Source: {e.source}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Notes Tab ────────────────────────────────────────────────────────────────
function NotesTab({ caseId, canEdit }: { caseId: string; canEdit: boolean }) {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editTitle, setEditTitle] = useState('');

  const { data: notes = [], isLoading } = useQuery<Note[]>({
    queryKey: ['notes', caseId],
    queryFn: () => apiClient.getNotes(caseId),
  });

  const createMutation = useMutation({
    mutationFn: () => apiClient.createNote(caseId, content, title || undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notes', caseId] });
      setContent('');
      setTitle('');
      toast.success('Note saved');
    },
    onError: () => toast.error('Failed to save note'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id }: { id: string }) => apiClient.updateNote(id, editContent, editTitle || undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notes', caseId] });
      setEditingId(null);
      toast.success('Note updated');
    },
    onError: () => toast.error('Failed to update note'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteNote(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notes', caseId] });
      toast.success('Note deleted');
    },
    onError: () => toast.error('Failed to delete note'),
  });

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setEditContent(note.content);
    setEditTitle(note.title || '');
  };

  return (
    <div className="space-y-4">
      {/* Add note form */}
      {canEdit && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-indigo-400" /> Add Note
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <input
              type="text"
              placeholder="Note title (optional)"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full text-sm bg-muted/40 border border-border rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-muted-foreground"
            />
            <textarea
              placeholder="Write your investigation note here..."
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={4}
              className="w-full text-sm bg-muted/40 border border-border rounded-md px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-muted-foreground"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => createMutation.mutate()}
                disabled={!content.trim() || createMutation.isPending}
                className="bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                {createMutation.isPending
                  ? <Loader2 className="w-3 h-3 animate-spin mr-1" />
                  : <Plus className="w-3 h-3 mr-1" />}
                Save Note
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes list */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <StickyNote className="w-8 h-8 mx-auto mb-2 opacity-20" />
          <p className="text-sm">No notes yet.</p>
          <p className="text-xs mt-1 opacity-60">Add quick investigation notes for this case.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note: Note) => (
            <Card key={note.id} className="border-border hover:border-indigo-500/30 transition-colors">
              <CardContent className="p-4">
                {editingId === note.id ? (
                  /* Edit mode */
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      placeholder="Title (optional)"
                      className="w-full text-sm bg-muted/40 border border-border rounded px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <textarea
                      value={editContent}
                      onChange={e => setEditContent(e.target.value)}
                      rows={4}
                      className="w-full text-sm bg-muted/40 border border-border rounded px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <div className="flex gap-2 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                      <Button
                        size="sm"
                        onClick={() => updateMutation.mutate({ id: note.id })}
                        disabled={!editContent.trim() || updateMutation.isPending}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white"
                      >
                        {updateMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                        Update
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* View mode */
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        {note.title && (
                          <p className="text-sm font-semibold text-foreground mb-1">{note.title}</p>
                        )}
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{note.content}</p>
                      </div>
                      {/* Actions — only for own notes or admin */}
                      {(note.created_by === user?.id || user?.role === 'administrator') && (
                        <div className="flex gap-1 flex-shrink-0">
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => startEdit(note)}>
                            <Pencil className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost" size="sm"
                            className="h-7 w-7 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            onClick={() => {
                              if (confirm('Delete this note?')) deleteMutation.mutate(note.id);
                            }}
                            disabled={deleteMutation.isPending}
                          >
                            <Trash className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-3 pt-2 border-t border-border/50">
                      <span className="text-[11px] text-muted-foreground">
                        {note.created_by_name || 'Unknown'}
                      </span>
                      <span className="text-[11px] text-muted-foreground">·</span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelativeTime(note.updated_at !== note.created_at ? note.updated_at : note.created_at)}
                        {note.updated_at !== note.created_at && ' (edited)'}
                      </span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Case Detail Page ────────────────────────────────────────────────────
export default function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const { data: caseData, isLoading } = useCase(id);
  const deleteCase = useDeleteCase();
  const [editOpen, setEditOpen] = useState(false);

  const isForensicOfficer = user?.role === 'forensic_officer' || user?.role === 'administrator';
  const isInvestigator = user?.role === 'investigator';
  const canEdit = isInvestigator || user?.role === 'administrator';

  const submitMutation = useMutation({
    mutationFn: () => apiClient.submitCase(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['case', id] }); toast.success('Case submitted for review'); },
    onError: () => toast.error('Submission failed'),
  });

  const approveMutation = useMutation({
    mutationFn: () => apiClient.approveCase(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['case', id] }); toast.success('Case approved'); },
    onError: () => toast.error('Approval failed'),
  });

  const rejectMutation = useMutation({
    mutationFn: (reason: string) => apiClient.rejectCase(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['case', id] }); toast.success('Case rejected'); },
    onError: () => toast.error('Rejection failed'),
  });

  const handleDelete = async () => {
    if (!confirm('Delete this case? This cannot be undone.')) return;
    await deleteCase.mutateAsync(id);
    router.push('/cases');
  };

  if (isLoading) return (
    <DashboardLayout title="Case">
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    </DashboardLayout>
  );

  if (!caseData) return (
    <DashboardLayout title="Not Found">
      <div className="text-center py-20 text-muted-foreground">
        <p>Case not found.</p>
        <Link href="/cases"><Button className="mt-4" variant="outline">Back</Button></Link>
      </div>
    </DashboardLayout>
  );

  const c = caseData;

  return (
    <DashboardLayout title={c.case_number}>
      <div className="space-y-5 max-w-5xl">
        {/* Back + Actions */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Link href="/cases">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Cases
            </Button>
          </Link>
          <div className="flex gap-2">
            {canEdit && (
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Edit className="w-3.5 h-3.5 mr-1" /> Edit
              </Button>
            )}
            {(user?.role === 'administrator') && (
              <Button variant="outline" size="sm" className="text-red-500 border-red-500/30 hover:bg-red-500/10"
                onClick={handleDelete} disabled={deleteCase.isPending}>
                <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
              </Button>
            )}
          </div>
        </div>

        {/* Case Header */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-xs font-mono text-muted-foreground">{c.case_number}</span>
                    <span className={`text-xs px-2 py-0.5 rounded font-medium border ${getPriorityColor(c.priority)}`}>{c.priority}</span>
                    <span className={`text-xs px-2 py-0.5 rounded font-medium border ${getStatusColor(c.status)}`}>
                      {getStatusLabel(c.status)}
                    </span>
                    {c.risk_score !== null && c.risk_score !== undefined && (
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${getRiskColor(c.risk_score >= 75 ? 'critical' : c.risk_score >= 50 ? 'high' : c.risk_score >= 25 ? 'medium' : 'low')}`}>
                        Risk {Math.round(c.risk_score)}/100
                      </span>
                    )}
                  </div>
                  <h1 className="text-xl font-bold">{c.title}</h1>
                  <p className="text-sm text-muted-foreground mt-1">{c.description}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1 mt-4 text-xs text-muted-foreground">
                {c.assigned_investigator_name && (
                  <span className="flex items-center gap-1"><User className="w-3 h-3" /> {c.assigned_investigator_name}</span>
                )}
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Created {formatDate(c.created_at)}</span>
                {c.incident_date && (
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Incident {formatDate(c.incident_date)}</span>
                )}
                {c.incident_location?.address && (
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {c.incident_location.address}</span>
                )}
                {c.tags?.length > 0 && (
                  <span className="flex items-center gap-1"><Tag className="w-3 h-3" /> {c.tags.join(', ')}</span>
                )}
              </div>

              {/* Approval info */}
              {c.status === 'active' && c.approved_by_name && (
                <div className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
                  <CheckCircle className="w-3 h-3 inline mr-1 text-green-400" />
                  Approved by <strong>{c.approved_by_name}</strong> on {c.approved_at ? formatDate(c.approved_at) : '—'}
                </div>
              )}
              {c.status === 'rejected' && (
                <div className="mt-3 pt-3 border-t border-red-500/20 text-xs text-red-400">
                  <XCircle className="w-3 h-3 inline mr-1" />
                  Rejected by <strong>{c.rejected_by_name}</strong>
                  {c.rejection_reason && <span className="ml-2 text-muted-foreground">— {c.rejection_reason}</span>}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Action Banners */}
        {isForensicOfficer && c.status === 'under_review' && (
          <ApprovalBanner
            caseData={c}
            onApprove={() => approveMutation.mutate()}
            onReject={(reason: string) => rejectMutation.mutate(reason)}
            approving={approveMutation.isPending}
            rejecting={rejectMutation.isPending}
          />
        )}
        {canEdit && c.status === 'pending' && (
          <SubmitBanner onSubmit={() => submitMutation.mutate()} submitting={submitMutation.isPending} />
        )}

        {/* Tabs — all forensic features inside the case */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Tabs defaultValue="overview">
            <TabsList className="w-full justify-start overflow-x-auto h-auto flex-wrap gap-0.5 bg-muted/40 p-1 rounded-lg">
              {[
                { value: 'overview', label: 'Overview' },
                { value: 'evidence', label: `Evidence (${c.evidence_count})` },
                { value: 'documents', label: `Reports (${c.ai_analysis_count})` },
                { value: 'analysis', label: 'Analysis' },
                { value: 'timeline', label: 'Timeline' },
                { value: 'risk', label: 'Risk' },
                { value: 'anomalies', label: 'Anomalies' },
                { value: 'notes', label: '📝 Notes' },
              ].map(t => (
                <TabsTrigger key={t.value} value={t.value} className="text-xs px-3 py-1.5">
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <div className="mt-4">
              <TabsContent value="overview">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {c.victim_info && Object.values(c.victim_info).some(Boolean) && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><User className="w-4 h-4" /> Victim</CardTitle></CardHeader>
                      <CardContent>
                        <dl className="space-y-1.5 text-sm">
                          {c.victim_info.full_name && <div className="flex justify-between"><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{c.victim_info.full_name}</dd></div>}
                          {c.victim_info.age && <div className="flex justify-between"><dt className="text-muted-foreground">Age</dt><dd className="font-medium">{c.victim_info.age}</dd></div>}
                          {c.victim_info.gender && <div className="flex justify-between"><dt className="text-muted-foreground">Gender</dt><dd className="font-medium capitalize">{c.victim_info.gender}</dd></div>}
                          {c.victim_info.nationality && <div className="flex justify-between"><dt className="text-muted-foreground">Nationality</dt><dd className="font-medium">{c.victim_info.nationality}</dd></div>}
                        </dl>
                      </CardContent>
                    </Card>
                  )}
                  {c.incident_location && Object.values(c.incident_location).some(Boolean) && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><MapPin className="w-4 h-4" /> Location</CardTitle></CardHeader>
                      <CardContent>
                        <dl className="space-y-1.5 text-sm">
                          {c.incident_location.address && <div className="flex justify-between"><dt className="text-muted-foreground">Address</dt><dd className="font-medium">{c.incident_location.address}</dd></div>}
                          {c.incident_location.city && <div className="flex justify-between"><dt className="text-muted-foreground">City</dt><dd className="font-medium">{c.incident_location.city}</dd></div>}
                          {c.incident_location.country && <div className="flex justify-between"><dt className="text-muted-foreground">Country</dt><dd className="font-medium">{c.incident_location.country}</dd></div>}
                        </dl>
                      </CardContent>
                    </Card>
                  )}
                  <Card className="md:col-span-2">
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Case Information</CardTitle></CardHeader>
                    <CardContent>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                        <div><dt className="text-muted-foreground text-xs">Case Number</dt><dd className="font-mono font-medium">{c.case_number}</dd></div>
                        <div><dt className="text-muted-foreground text-xs">Status</dt><dd><span className={`text-xs px-1.5 py-0.5 rounded font-medium border ${getStatusColor(c.status)}`}>{getStatusLabel(c.status)}</span></dd></div>
                        <div><dt className="text-muted-foreground text-xs">Priority</dt><dd><span className={`text-xs px-1.5 py-0.5 rounded font-medium border ${getPriorityColor(c.priority)}`}>{c.priority}</span></dd></div>
                        <div><dt className="text-muted-foreground text-xs">Created by</dt><dd className="font-medium">{c.created_by_name || '—'}</dd></div>
                        {c.approved_by_name && <div><dt className="text-muted-foreground text-xs">Approved by</dt><dd className="font-medium">{c.approved_by_name}</dd></div>}
                        {c.approved_at && <div><dt className="text-muted-foreground text-xs">Approved at</dt><dd className="font-medium">{formatDate(c.approved_at)}</dd></div>}
                        {c.rejected_by_name && <div><dt className="text-muted-foreground text-xs">Rejected by</dt><dd className="font-medium text-red-400">{c.rejected_by_name}</dd></div>}
                        {c.rejection_reason && <div className="col-span-2"><dt className="text-muted-foreground text-xs">Rejection reason</dt><dd className="font-medium text-red-400">{c.rejection_reason}</dd></div>}
                      </dl>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="evidence">
                <EvidenceTab caseId={id} canEdit={canEdit} />
              </TabsContent>

              <TabsContent value="documents">
                <DocumentsTab caseId={id} canEdit={canEdit} />
              </TabsContent>

              <TabsContent value="analysis">
                <AnalysisTab caseId={id} />
              </TabsContent>

              <TabsContent value="timeline">
                <TimelineTab caseId={id} />
              </TabsContent>

              <TabsContent value="risk">
                <RiskTab caseId={id} />
              </TabsContent>

              <TabsContent value="anomalies">
                <AnomaliesTab caseId={id} />
              </TabsContent>

              <TabsContent value="notes">
                <NotesTab caseId={id} canEdit={canEdit || isForensicOfficer} />
              </TabsContent>
            </div>
          </Tabs>
        </motion.div>
      </div>

      <EditCaseDialog open={editOpen} onClose={() => setEditOpen(false)} caseData={c} />
    </DashboardLayout>
  );
}
