'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Upload, Microscope, CheckCircle, Clock, AlertCircle,
  Loader2, Brain, ChevronDown, ChevronUp
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { UploadAutopsyDialog } from '@/components/autopsy/upload-autopsy-dialog';
import { TimeOfDeathForm } from '@/components/autopsy/tod-form';
import { apiClient } from '@/lib/api';
import { formatDateTime, formatConfidence } from '@/lib/utils';
import type { AutopsyReport } from '@/types';

function AutopsyPageInner() {
  const searchParams = useSearchParams();
  const [caseId, setCaseId] = useState(searchParams.get('case') || '');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<AutopsyReport | null>(null);
  const [activeTab, setActiveTab] = useState('reports');
  const qc = useQueryClient();

  const { data: cases } = useQuery({
    queryKey: ['cases-dropdown'],
    queryFn: () => apiClient.listCases({ page_size: 100 }),
  });

  const { data: reportsData, isLoading } = useQuery({
    queryKey: ['autopsy-reports', caseId],
    queryFn: () => apiClient.listAutopsyReports(caseId),
    enabled: !!caseId,
    refetchInterval: (q) => {
      const d = q.state.data as any;
      const reports = d?.reports ?? [];
      return reports.some((r: any) => r.status === 'processing' || r.status === 'pending')
        ? 3000
        : false;
    },
  });

  const refreshReport = async (id: string) => {
    const updated = await apiClient.getAutopsyReport(id);
    setSelectedReport(updated);
    qc.invalidateQueries({ queryKey: ['autopsy-reports', caseId] });
  };

  return (
    <DashboardLayout title="AI Autopsy Analysis">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Autopsy Report Analysis</h2>
            <p className="text-muted-foreground text-sm">
              AI-powered extraction with full OCR support
            </p>
          </div>
          <Button
            onClick={() => setUploadOpen(true)}
            disabled={!caseId}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            <Upload className="w-4 h-4 mr-2" />Upload Report
          </Button>
        </div>

        <Alert variant="warning">
          <AlertDescription>
            ⚠️ AI analysis is an investigation support tool only. All findings must be verified
            by a licensed forensic pathologist before any official determination.
          </AlertDescription>
        </Alert>

        {/* Case selector */}
        <Select value={caseId} onValueChange={setCaseId}>
          <SelectTrigger className="w-full sm:w-80">
            <SelectValue placeholder="Select a case…" />
          </SelectTrigger>
          <SelectContent>
            {cases?.cases.map(c => (
              <SelectItem key={c.id} value={c.id}>
                {c.case_number} — {c.title.slice(0, 35)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="reports">Autopsy Reports</TabsTrigger>
            <TabsTrigger value="tod">Time of Death</TabsTrigger>
          </TabsList>

          {/* ── Reports Tab ── */}
          <TabsContent value="reports" className="mt-4">
            {!caseId ? (
              <div className="text-center py-20 text-muted-foreground">
                <Microscope className="w-16 h-16 mx-auto opacity-20 mb-4" />
                <p>Select a case to view autopsy reports</p>
              </div>
            ) : isLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Report list */}
                <div className="space-y-3">
                  {reportsData?.reports.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
                      <Microscope className="w-12 h-12 mx-auto opacity-20 mb-3" />
                      <p className="text-sm">No autopsy reports uploaded yet</p>
                      <Button
                        onClick={() => setUploadOpen(true)}
                        size="sm"
                        className="mt-3 bg-indigo-600 hover:bg-indigo-700"
                      >
                        Upload First Report
                      </Button>
                    </div>
                  ) : (
                    reportsData?.reports.map((report) => (
                      <Card
                        key={report.id}
                        className={`cursor-pointer transition-all hover:border-indigo-500/40 ${
                          selectedReport?.id === report.id
                            ? 'border-indigo-500 bg-indigo-500/5'
                            : ''
                        }`}
                        onClick={() => {
                          setSelectedReport(report);
                          if (report.status === 'pending' || report.status === 'processing') {
                            refreshReport(report.id);
                          }
                        }}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <StatusIcon status={report.status} />
                              <div>
                                <p className="font-medium text-sm">{report.file_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {formatDateTime(report.created_at)}
                                </p>
                                {report.ocr_applied && (
                                  <span className="text-xs text-amber-400">OCR applied</span>
                                )}
                              </div>
                            </div>
                            <StatusBadge status={report.status} />
                          </div>
                          {report.status === 'completed' && report.analysis && (
                            <div className="mt-2 text-xs text-muted-foreground">
                              Confidence: {formatConfidence(report.analysis.confidence_score)} ·{' '}
                              {report.processing_time_seconds?.toFixed(1)}s
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>

                {/* Analysis panel */}
                <div>
                  {!selectedReport ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground border border-dashed rounded-lg p-8 text-center">
                      <div>
                        <Brain className="w-10 h-10 mx-auto opacity-20 mb-2" />
                        <p className="text-sm">Select a report to view AI analysis</p>
                      </div>
                    </div>
                  ) : selectedReport.status === 'processing' || selectedReport.status === 'pending' ? (
                    <Card className="flex items-center justify-center h-full">
                      <CardContent className="text-center py-12">
                        <Loader2 className="w-12 h-12 mx-auto text-indigo-400 animate-spin mb-4" />
                        <p className="font-medium">Analyzing report…</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          OCR + AI extraction in progress
                        </p>
                        <Button
                          onClick={() => refreshReport(selectedReport.id)}
                          variant="outline"
                          size="sm"
                          className="mt-4"
                        >
                          Refresh Status
                        </Button>
                      </CardContent>
                    </Card>
                  ) : selectedReport.status === 'failed' ? (
                    <Card>
                      <CardContent className="py-8 text-center text-red-400">
                        <AlertCircle className="w-10 h-10 mx-auto mb-2" />
                        <p>Analysis failed. Please re-upload.</p>
                      </CardContent>
                    </Card>
                  ) : selectedReport.analysis ? (
                    <AutopsyAnalysisPanel report={selectedReport} />
                  ) : null}
                </div>
              </div>
            )}
          </TabsContent>

          {/* ── Time of Death Tab ── */}
          <TabsContent value="tod" className="mt-4">
            {!caseId ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>Select a case first</p>
              </div>
            ) : (
              <TimeOfDeathForm caseId={caseId} />
            )}
          </TabsContent>
        </Tabs>
      </div>

      {caseId && (
        <UploadAutopsyDialog
          open={uploadOpen}
          onClose={() => {
            setUploadOpen(false);
            qc.invalidateQueries({ queryKey: ['autopsy-reports', caseId] });
          }}
          caseId={caseId}
        />
      )}
    </DashboardLayout>
  );
}

/* ── Sub-components ─────────────────────────────── */

function StatusIcon({ status }: { status: string }) {
  if (status === 'completed') return <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />;
  if (status === 'processing' || status === 'pending')
    return <Loader2 className="w-5 h-5 text-indigo-400 animate-spin flex-shrink-0" />;
  if (status === 'failed') return <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />;
  return <Clock className="w-5 h-5 text-muted-foreground flex-shrink-0" />;
}

function StatusBadge({ status }: { status: string }) {
  const v =
    status === 'completed' ? 'success' :
    status === 'failed' ? 'danger' : 'warning';
  return <Badge variant={v as any}>{status}</Badge>;
}

function AutopsyAnalysisPanel({ report }: { report: AutopsyReport }) {
  const a = report.analysis!;
  const [showReasoning, setShowReasoning] = useState(false);

  return (
    <div className="space-y-4 max-h-[72vh] overflow-y-auto scrollbar-thin pr-1">
      {/* Confidence bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">AI Confidence</span>
            <span className="text-sm font-bold text-indigo-400">
              {formatConfidence(a.confidence_score)}
            </span>
          </div>
          <Progress value={a.confidence_score * 100} className="h-2" />
        </CardContent>
      </Card>

      {/* Core findings */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Core Findings</CardTitle></CardHeader>
        <CardContent className="p-4 pt-0 space-y-2 text-sm">
          {[
            ['Cause of Death', a.cause_of_death],
            ['Manner of Death', a.manner_of_death
              ? a.manner_of_death.charAt(0).toUpperCase() + a.manner_of_death.slice(1)
              : null],
            ['Mechanism', a.mechanism_of_death],
            ['Pathologist', a.pathologist],
            ['Autopsy Date', a.autopsy_date],
          ].filter(([, v]) => v).map(([label, value]) => (
            <div key={label as string} className="flex justify-between gap-2">
              <span className="text-muted-foreground flex-shrink-0">{label}</span>
              <span className="font-medium text-right">{value}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* PMI */}
      {a.pmi_estimate && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">PMI Estimate</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-center gap-3 mb-2">
              <div className="text-center">
                <p className="text-2xl font-bold text-indigo-400">
                  {a.pmi_estimate.most_likely_hours.toFixed(1)}h
                </p>
                <p className="text-xs text-muted-foreground">Most Likely</p>
              </div>
              <div className="flex-1 text-center text-xs text-muted-foreground">
                {a.pmi_estimate.min_hours.toFixed(1)}h — {a.pmi_estimate.max_hours.toFixed(1)}h
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-green-400">
                  {formatConfidence(a.pmi_estimate.confidence)}
                </p>
                <p className="text-xs text-muted-foreground">Confidence</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{a.pmi_estimate.explanation}</p>
          </CardContent>
        </Card>
      )}

      {/* Toxicology */}
      {a.toxicology_findings.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Toxicology ({a.toxicology_findings.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-2">
            {a.toxicology_findings.map((t, i) => (
              <div key={i} className="p-2 bg-muted/50 rounded text-sm">
                <p className="font-medium">
                  {t.substance}
                  {t.concentration && (
                    <span className="text-muted-foreground font-normal"> — {t.concentration}</span>
                  )}
                </p>
                {t.significance && (
                  <p className="text-xs text-muted-foreground mt-0.5">{t.significance}</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Injury Patterns */}
      {a.injury_patterns.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Injury Patterns ({a.injury_patterns.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-2">
            {a.injury_patterns.map((ip, i) => (
              <div key={i} className="p-2 bg-muted/50 rounded text-sm">
                <p className="font-medium">
                  {ip.type}{' '}
                  <span className="text-muted-foreground font-normal">— {ip.location}</span>
                </p>
                <p className="text-xs text-muted-foreground">{ip.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      {a.summary && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Investigator Summary</CardTitle></CardHeader>
          <CardContent className="p-4 pt-0">
            <p className="text-sm leading-relaxed">{a.summary}</p>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {a.recommendations.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Recommendations</CardTitle></CardHeader>
          <CardContent className="p-4 pt-0">
            <ul className="space-y-1.5">
              {a.recommendations.map((r, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-indigo-400 flex-shrink-0">→</span>{r}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Reasoning — collapsible */}
      {Object.keys(a.reasoning).length > 0 && (
        <Card>
          <button className="w-full text-left" onClick={() => setShowReasoning(p => !p)}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">AI Reasoning (Explainability)</CardTitle>
              {showReasoning
                ? <ChevronUp className="w-4 h-4" />
                : <ChevronDown className="w-4 h-4" />}
            </CardHeader>
          </button>
          {showReasoning && (
            <CardContent className="p-4 pt-0 space-y-3">
              {Object.entries(a.reasoning).map(([k, v]) => (
                <div key={k}>
                  <p className="text-xs font-semibold text-indigo-400 capitalize">
                    {k.replace(/_/g, ' ')}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{v}</p>
                </div>
              ))}
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}

export default function AutopsyPage() {
  return (
    <Suspense fallback={
      <DashboardLayout title="AI Autopsy Analysis">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </DashboardLayout>
    }>
      <AutopsyPageInner />
    </Suspense>
  );
}
