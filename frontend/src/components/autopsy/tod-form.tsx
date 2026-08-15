'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Thermometer, Wind, Clock, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { apiClient } from '@/lib/api';
import { formatConfidence } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { TimeOfDeathResponse } from '@/types';

const schema = z.object({
  body_temperature_celsius: z.coerce.number().optional(),
  ambient_temperature_celsius: z.coerce.number().optional(),
  humidity_percent: z.coerce.number().min(0).max(100).optional(),
  body_weight_kg: z.coerce.number().optional(),
  rigor_mortis_stage: z.string().optional(),
  livor_mortis_stage: z.string().optional(),
  environment_type: z.string().optional(),
  clothing_description: z.string().optional(),
  additional_notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function TimeOfDeathForm({ caseId }: { caseId: string }) {
  const [result, setResult] = useState<TimeOfDeathResponse | null>(null);
  const { register, handleSubmit, setValue } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (data: FormData) => apiClient.estimateTimeOfDeath({ case_id: caseId, ...data }),
    onSuccess: (data) => { setResult(data); toast.success('PMI estimated successfully'); },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Estimation failed'),
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Input Form */}
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Clock className="w-4 h-4 text-indigo-400" />Forensic Indicators</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Body Temp (°C)</Label>
                <Input type="number" step="0.1" placeholder="e.g. 30.5" {...register('body_temperature_celsius')} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Ambient Temp (°C)</Label>
                <Input type="number" step="0.1" placeholder="e.g. 20.0" {...register('ambient_temperature_celsius')} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Humidity (%)</Label>
                <Input type="number" step="1" placeholder="e.g. 65" {...register('humidity_percent')} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Body Weight (kg)</Label>
                <Input type="number" step="0.5" placeholder="e.g. 75" {...register('body_weight_kg')} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Rigor Mortis Stage</Label>
              <Select onValueChange={v => setValue('rigor_mortis_stage', v)}>
                <SelectTrigger><SelectValue placeholder="Select stage..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (0-3h)</SelectItem>
                  <SelectItem value="early">Early (2-6h)</SelectItem>
                  <SelectItem value="developing">Developing (4-8h)</SelectItem>
                  <SelectItem value="full">Full (6-12h)</SelectItem>
                  <SelectItem value="partially_resolved">Partially Resolved (12-24h)</SelectItem>
                  <SelectItem value="resolved">Fully Resolved (24-48h)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Livor Mortis Stage</Label>
              <Select onValueChange={v => setValue('livor_mortis_stage', v)}>
                <SelectTrigger><SelectValue placeholder="Select stage..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="early">Early, Blanchable (1-4h)</SelectItem>
                  <SelectItem value="well_developed">Well Developed (4-8h)</SelectItem>
                  <SelectItem value="fixed">Fixed, Non-blanchable (8h+)</SelectItem>
                  <SelectItem value="pronounced">Pronounced/Dark (12h+)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Environment</Label>
              <Select onValueChange={v => setValue('environment_type', v)}>
                <SelectTrigger><SelectValue placeholder="Select environment..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="air_still">Still Air (indoor)</SelectItem>
                  <SelectItem value="air_moving">Moving Air / Outdoor</SelectItem>
                  <SelectItem value="water_still">Still Water</SelectItem>
                  <SelectItem value="water_flowing">Flowing Water</SelectItem>
                  <SelectItem value="buried">Buried</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" loading={mutation.isPending} className="w-full bg-indigo-600 hover:bg-indigo-700">
              Estimate Time of Death
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        {!result ? (
          <Card className="h-full flex items-center justify-center">
            <CardContent className="text-center py-12 text-muted-foreground">
              <Thermometer className="w-12 h-12 mx-auto opacity-20 mb-3" />
              <p className="text-sm">Fill in forensic indicators to estimate PMI</p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">PMI Estimate</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-end gap-2 mb-3">
                  <span className="text-4xl font-bold text-indigo-400">{result.pmi_most_likely_hours.toFixed(1)}</span>
                  <span className="text-muted-foreground mb-1">hours (most likely)</span>
                </div>
                <p className="text-sm text-muted-foreground">Range: {result.pmi_min_hours.toFixed(1)}h — {result.pmi_max_hours.toFixed(1)}h</p>
                <div className="flex items-center gap-2 mt-3">
                  <span className="text-xs text-muted-foreground">Confidence</span>
                  <Progress value={result.confidence * 100} className="flex-1 h-1.5" />
                  <span className="text-xs font-medium text-indigo-400">{formatConfidence(result.confidence)}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Medical Explanation</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground leading-relaxed">{result.medical_explanation}</p></CardContent>
            </Card>

            {result.contributing_factors.length > 0 && (
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Contributing Factors</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {result.contributing_factors.map((f, i) => (
                    <div key={i} className="p-3 bg-muted/50 rounded-lg">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{f.factor}</span>
                        <span className="text-muted-foreground">{f.pmi_estimate}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{f.explanation}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <p className="text-xs text-amber-400 flex gap-1.5"><AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />{result.disclaimer}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
