'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Shield, RefreshCw, AlertTriangle, TrendingUp, CheckCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { apiClient } from '@/lib/api';
import { formatDateTime, formatConfidence, getRiskColor } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { RiskScore } from '@/types';

function RiskPageInner() {
  const searchParams = useSearchParams();
  const [caseId, setCaseId] = useState(searchParams.get('case') || '');
  const qc = useQueryClient();

  const { data: cases } = useQuery({ queryKey: ['cases-dropdown'], queryFn: () => apiClient.listCases({ page_size: 100 }) });
  const { data: riskData, isLoading } = useQuery({
    queryKey: ['risk-score', caseId],
    queryFn: () => apiClient.getRiskScore(caseId),
    enabled: !!caseId,
  });

  const calcMutation = useMutation({
    mutationFn: () => apiClient.calculateRiskScore(caseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['risk-score', caseId] });
      toast.success('Risk score calculated');
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Calculation failed'),
  });

  const riskScore = riskData as RiskScore | null;
  const hasScore = riskScore && riskScore.overall_score !== undefined;

  const riskBarColor: Record<string, string> = {
    low: 'bg-green-500', medium: 'bg-yellow-500', high: 'bg-orange-500', critical: 'bg-red-500',
  };

  return (
    <DashboardLayout title="Risk Scoring">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Case Risk Assessment</h2>
            <p className="text-muted-foreground text-sm">AI-powered multi-factor risk analysis with full transparency</p>
          </div>
          <Button
            onClick={() => calcMutation.mutate()}
            disabled={!caseId || calcMutation.isPending}
            loading={calcMutation.isPending}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            <RefreshCw className="w-4 h-4 mr-2" />Calculate Risk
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
            <Shield className="w-16 h-16 mx-auto opacity-20 mb-4" />
            <p>Select a case to view its risk score</p>
          </div>
        ) : isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-48" />
            <Skeleton className="h-64" />
          </div>
        ) : !hasScore ? (
          <div className="text-center py-20 text-muted-foreground border border-dashed rounded-lg">
            <Shield className="w-12 h-12 mx-auto opacity-20 mb-3" />
            <p className="text-sm font-medium">No risk score calculated yet</p>
            <Button onClick={() => calcMutation.mutate()} loading={calcMutation.isPending} className="mt-4 bg-indigo-600 hover:bg-indigo-700" size="sm">
              Calculate Risk Score
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Score Card */}
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="lg:col-span-1">
              <Card className="h-full">
                <CardContent className="p-6 flex flex-col items-center text-center">
                  <div className={`w-32 h-32 rounded-full flex items-center justify-center text-4xl font-bold mb-4 border-8 ${
                    riskScore.risk_level === 'critical' ? 'border-red-500 text-red-400 bg-red-500/10'
                    : riskScore.risk_level === 'high' ? 'border-orange-500 text-orange-400 bg-orange-500/10'
                    : riskScore.risk_level === 'medium' ? 'border-yellow-500 text-yellow-400 bg-yellow-500/10'
                    : 'border-green-500 text-green-400 bg-green-500/10'
                  }`}>
                    {riskScore.overall_score.toFixed(0)}
                  </div>
                  <p className="text-lg font-bold capitalize">{riskScore.risk_level} Risk</p>
                  <p className="text-sm text-muted-foreground mt-1">{formatConfidence(riskScore.confidence)} confidence</p>
                  <div className="w-full mt-4">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>0</span><span>50</span><span>100</span>
                    </div>
                    <div className="h-3 bg-muted rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${riskScore.overall_score}%` }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                        className={`h-full rounded-full ${riskBarColor[riskScore.risk_level]}`}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-4">{riskScore.summary}</p>
                  <p className="text-xs text-muted-foreground mt-2">Calculated: {formatDateTime(riskScore.created_at)}</p>
                </CardContent>
              </Card>
            </motion.div>

            {/* Factors & Recommendations */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="lg:col-span-2 space-y-5">
              {/* Contributing Factors */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-indigo-400" />Contributing Factors
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {riskScore.factors.map((factor, i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium">{factor.factor}</span>
                        <span className="text-sm font-bold text-indigo-400">+{factor.contribution.toFixed(0)} pts</span>
                      </div>
                      <Progress value={(factor.contribution / 30) * 100} className="h-1.5 mb-2" />
                      <p className="text-xs text-muted-foreground">{factor.explanation}</p>
                      {i < riskScore.factors.length - 1 && <Separator className="mt-3" />}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Recommendations */}
              {riskScore.recommendations.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-400" />Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {riskScore.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-indigo-400 flex-shrink-0 mt-0.5">→</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </motion.div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function RiskPage() {
  return (
    <Suspense fallback={
      <DashboardLayout title="Risk Scoring">
        <div className="space-y-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-64" />
        </div>
      </DashboardLayout>
    }>
      <RiskPageInner />
    </Suspense>
  );
}
