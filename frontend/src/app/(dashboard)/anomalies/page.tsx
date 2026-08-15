'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { AlertTriangle, Scan, CheckCircle, XCircle, Shield } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { apiClient } from '@/lib/api';
import { formatDateTime, getSeverityColor } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Anomaly } from '@/types';

function AnomaliesPageInner() {
  const searchParams = useSearchParams();
  const [caseId, setCaseId] = useState(searchParams.get('case') || '');
  const [resolveTarget, setResolveTarget] = useState<Anomaly | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const qc = useQueryClient();

  const { data: cases } = useQuery({ queryKey: ['cases-dropdown'], queryFn: () => apiClient.listCases({ page_size: 100 }) });
  const { data, isLoading } = useQuery({
    queryKey: ['anomalies', caseId],
    queryFn: () => apiClient.getAnomalies(caseId),
    enabled: !!caseId,
  });

  const detectMutation = useMutation({
    mutationFn: () => apiClient.detectAnomalies(caseId),
    onSuccess: (d: any) => {
      qc.invalidateQueries({ queryKey: ['anomalies', caseId] });
      toast.success(`Detection complete: ${d.total} anomalies found`);
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Detection failed'),
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) => apiClient.resolveAnomaly(id, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['anomalies', caseId] });
      toast.success('Anomaly resolved');
      setResolveTarget(null);
      setResolutionNotes('');
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to resolve'),
  });

  const anomalies: Anomaly[] = data?.anomalies || [];
  const unresolved = anomalies.filter(a => !a.is_resolved);
  const resolved = anomalies.filter(a => a.is_resolved);

  return (
    <DashboardLayout title="Anomaly Detection">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Anomaly Detection</h2>
            <p className="text-muted-foreground text-sm">
              {unresolved.length} unresolved · {resolved.length} resolved
            </p>
          </div>
          <Button
            onClick={() => detectMutation.mutate()}
            disabled={!caseId || detectMutation.isPending}
            loading={detectMutation.isPending}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            <Scan className="w-4 h-4 mr-2" />Run Detection
          </Button>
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

        {!caseId ? (
          <div className="text-center py-20 text-muted-foreground">
            <AlertTriangle className="w-16 h-16 mx-auto opacity-20 mb-4" />
            <p>Select a case to detect anomalies</p>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        ) : anomalies.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground border border-dashed rounded-lg">
            <Shield className="w-12 h-12 mx-auto opacity-20 mb-3" />
            <p className="text-sm font-medium">No anomalies detected yet</p>
            <p className="text-xs mt-1">Click "Run Detection" to analyze the case for inconsistencies</p>
            <Button onClick={() => detectMutation.mutate()} loading={detectMutation.isPending} className="mt-4 bg-indigo-600 hover:bg-indigo-700" size="sm">
              <Scan className="w-4 h-4 mr-2" />Run Detection Now
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {unresolved.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-red-400 mb-3 flex items-center gap-2">
                  <XCircle className="w-4 h-4" />Unresolved ({unresolved.length})
                </h3>
                <div className="space-y-3">
                  {unresolved.map((anomaly, i) => (
                    <motion.div key={anomaly.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                      <AnomalyCard anomaly={anomaly} onResolve={() => setResolveTarget(anomaly)} />
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {resolved.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-green-400 mb-3 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />Resolved ({resolved.length})
                </h3>
                <div className="space-y-3">
                  {resolved.map((anomaly, i) => (
                    <AnomalyCard key={anomaly.id} anomaly={anomaly} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Resolve Dialog */}
      <Dialog open={!!resolveTarget} onOpenChange={v => { if (!v) { setResolveTarget(null); setResolutionNotes(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve Anomaly</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {resolveTarget && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium text-sm">{resolveTarget.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{resolveTarget.description}</p>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Resolution Notes *</Label>
              <Textarea
                value={resolutionNotes}
                onChange={e => setResolutionNotes(e.target.value)}
                placeholder="Explain how this anomaly was investigated and resolved..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setResolveTarget(null); setResolutionNotes(''); }}>Cancel</Button>
            <Button
              onClick={() => resolveTarget && resolveMutation.mutate({ id: resolveTarget.id, notes: resolutionNotes })}
              loading={resolveMutation.isPending}
              disabled={!resolutionNotes.trim()}
              className="bg-green-600 hover:bg-green-700"
            >
              Mark Resolved
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

function AnomalyCard({ anomaly, onResolve }: { anomaly: Anomaly; onResolve?: () => void }) {
  const [expanded, setExpanded] = useState(false);

  const severityColors: Record<string, string> = {
    low: 'border-l-green-500 bg-green-500/5',
    medium: 'border-l-yellow-500 bg-yellow-500/5',
    high: 'border-l-orange-500 bg-orange-500/5',
    critical: 'border-l-red-500 bg-red-500/5',
  };

  const badgeVariants: Record<string, any> = {
    low: 'success', medium: 'warning', high: 'warning', critical: 'danger',
  };

  return (
    <Card className={`border-l-4 ${severityColors[anomaly.severity]} ${anomaly.is_resolved ? 'opacity-60' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge variant={badgeVariants[anomaly.severity]}>{anomaly.severity}</Badge>
              <span className="text-xs px-2 py-0.5 rounded bg-muted capitalize">
                {anomaly.anomaly_type.replace(/_/g, ' ')}
              </span>
              {anomaly.is_resolved && <Badge variant="success">Resolved</Badge>}
            </div>
            <h4 className="font-medium text-sm">{anomaly.title}</h4>
            <p className="text-xs text-muted-foreground mt-0.5">{anomaly.description}</p>

            <button
              className="text-xs text-indigo-400 mt-2 hover:text-indigo-300 flex items-center gap-1"
              onClick={() => setExpanded(p => !p)}
            >
              {expanded ? '▲' : '▼'} {expanded ? 'Hide' : 'Show'} explanation
            </button>

            {expanded && (
              <div className="mt-2 p-3 bg-muted/60 rounded-lg">
                <p className="text-xs leading-relaxed">{anomaly.explanation}</p>
                {anomaly.is_resolved && anomaly.resolution_notes && (
                  <div className="mt-2 pt-2 border-t border-border">
                    <p className="text-xs font-medium text-green-400">Resolution Notes:</p>
                    <p className="text-xs text-muted-foreground mt-1">{anomaly.resolution_notes}</p>
                  </div>
                )}
              </div>
            )}

            <p className="text-xs text-muted-foreground mt-2">{formatDateTime(anomaly.created_at)}</p>
          </div>

          {!anomaly.is_resolved && onResolve && (
            <Button size="sm" variant="outline" onClick={onResolve} className="flex-shrink-0 text-green-400 border-green-500/30 hover:bg-green-500/10">
              <CheckCircle className="w-3 h-3 mr-1" />Resolve
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AnomaliesPage() {
  return (
    <Suspense fallback={
      <DashboardLayout title="Anomaly Detection">
        <div className="space-y-3">{[...Array(4)].map((_,i)=><Skeleton key={i} className="h-28"/>)}</div>
      </DashboardLayout>
    }>
      <AnomaliesPageInner />
    </Suspense>
  );
}
