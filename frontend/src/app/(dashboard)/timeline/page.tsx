'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Plus, Clock, Filter, Zap, MapPin, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { CreateTimelineEventDialog } from '@/components/timeline/create-event-dialog';
import { DigitalCorrelationDialog } from '@/components/timeline/digital-correlation-dialog';
import { apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import type { TimelineEvent } from '@/types';

const EVENT_COLORS: Record<string, string> = {
  autopsy_finding:      'bg-purple-500/20 border-purple-500/40 text-purple-400',
  digital_evidence:     'bg-blue-500/20   border-blue-500/40   text-blue-400',
  witness_statement:    'bg-green-500/20  border-green-500/40  text-green-400',
  cctv_footage:         'bg-cyan-500/20   border-cyan-500/40   text-cyan-400',
  gps_data:             'bg-teal-500/20   border-teal-500/40   text-teal-400',
  call_log:             'bg-indigo-500/20 border-indigo-500/40 text-indigo-400',
  anomaly:              'bg-red-500/20    border-red-500/40    text-red-400',
  investigation_action: 'bg-orange-500/20 border-orange-500/40 text-orange-400',
  ai_inference:         'bg-yellow-500/20 border-yellow-500/40 text-yellow-400',
};

function TimelinePageInner() {
  const searchParams = useSearchParams();
  const [caseId, setCaseId] = useState(searchParams.get('case') || '');
  const [eventType, setEventType] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [correlateOpen, setCorrelateOpen] = useState(false);
  const qc = useQueryClient();

  const { data: cases } = useQuery({ queryKey: ['cases-dropdown'], queryFn: () => apiClient.listCases({ page_size: 100 }) });
  const { data, isLoading } = useQuery({
    queryKey: ['timeline', caseId, eventType],
    queryFn: () => apiClient.getTimelineEvents(caseId, eventType || undefined),
    enabled: !!caseId,
  });

  const deleteEvent = useMutation({
    mutationFn: ({ caseId, eventId }: { caseId: string; eventId: string }) =>
      apiClient.client.delete(`/timeline/case/${caseId}/events/${eventId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['timeline'] }),
  });

  const events: TimelineEvent[] = data?.events || [];

  return (
    <DashboardLayout title="Investigation Timeline">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Timeline</h2>
            <p className="text-muted-foreground text-sm">{events.length} events</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setCorrelateOpen(true)} disabled={!caseId}>
              <Zap className="w-4 h-4 mr-2" />Correlate Digital
            </Button>
            <Button onClick={() => setCreateOpen(true)} disabled={!caseId} className="bg-indigo-600 hover:bg-indigo-700">
              <Plus className="w-4 h-4 mr-2" />Add Event
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={caseId} onValueChange={setCaseId}>
            <SelectTrigger className="w-full sm:w-72"><SelectValue placeholder="Select a case..." /></SelectTrigger>
            <SelectContent>
              {cases?.cases.map(c => <SelectItem key={c.id} value={c.id}>{c.case_number} — {c.title.slice(0, 35)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={eventType} onValueChange={v => setEventType(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Filter by type..." /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="autopsy_finding">Autopsy Finding</SelectItem>
              <SelectItem value="digital_evidence">Digital Evidence</SelectItem>
              <SelectItem value="cctv_footage">CCTV Footage</SelectItem>
              <SelectItem value="gps_data">GPS Data</SelectItem>
              <SelectItem value="call_log">Call Log</SelectItem>
              <SelectItem value="witness_statement">Witness Statement</SelectItem>
              <SelectItem value="anomaly">Anomaly</SelectItem>
              <SelectItem value="investigation_action">Investigation Action</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {!caseId ? (
          <div className="text-center py-20 text-muted-foreground"><Clock className="w-16 h-16 mx-auto opacity-20 mb-4" /><p>Select a case to view its timeline</p></div>
        ) : isLoading ? (
          <div className="space-y-4">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
        ) : events.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground border border-dashed rounded-lg">
            <Clock className="w-12 h-12 mx-auto opacity-20 mb-3" />
            <p className="text-sm">No timeline events yet</p>
            <div className="flex gap-2 justify-center mt-4">
              <Button onClick={() => setCreateOpen(true)} size="sm" className="bg-indigo-600 hover:bg-indigo-700">Add Event</Button>
              <Button onClick={() => setCorrelateOpen(true)} size="sm" variant="outline">Correlate Digital Evidence</Button>
            </div>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />
            <div className="space-y-4 pl-16">
              {events.map((event, i) => (
                <motion.div key={event.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="relative">
                  {/* Timeline dot */}
                  <div className={`absolute -left-[2.9rem] w-4 h-4 rounded-full border-2 border-background ${event.is_anomaly ? 'bg-red-500' : 'bg-indigo-500'} flex items-center justify-center`} />

                  <Card className={`${event.is_anomaly ? 'border-red-500/30 bg-red-500/5' : 'hover:border-indigo-500/30'} transition-colors`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${EVENT_COLORS[event.event_type] || 'bg-muted text-muted-foreground'}`}>
                              {event.event_type.replace(/_/g, ' ')}
                            </span>
                            {event.is_anomaly && <span className="text-xs text-red-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />Anomaly</span>}
                            <span className="text-xs text-muted-foreground">{Math.round(event.confidence * 100)}% confidence</span>
                          </div>
                          <h4 className="font-medium text-sm">{event.title}</h4>
                          <p className="text-xs text-muted-foreground mt-0.5">{event.description}</p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDateTime(event.event_time)}</span>
                            {event.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{event.location}</span>}
                            <span>Source: {event.source}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

      {caseId && <CreateTimelineEventDialog open={createOpen} onClose={() => { setCreateOpen(false); qc.invalidateQueries({ queryKey: ['timeline'] }); }} caseId={caseId} />}
      {caseId && <DigitalCorrelationDialog open={correlateOpen} onClose={() => { setCorrelateOpen(false); qc.invalidateQueries({ queryKey: ['timeline'] }); }} caseId={caseId} />}
    </DashboardLayout>
  );
}

export default function TimelinePage() {
  return (
    <Suspense fallback={
      <DashboardLayout title="Investigation Timeline">
        <div className="space-y-3">{[...Array(4)].map((_,i)=><Skeleton key={i} className="h-20"/>)}</div>
      </DashboardLayout>
    }>
      <TimelinePageInner />
    </Suspense>
  );
}
