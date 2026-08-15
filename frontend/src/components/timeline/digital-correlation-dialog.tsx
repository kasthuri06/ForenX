'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Plus, X, Zap } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

interface Props { open: boolean; onClose: () => void; caseId: string; }

export function DigitalCorrelationDialog({ open, onClose, caseId }: Props) {
  const [cctvEntries, setCctvEntries] = useState([{ timestamp: '', location: '', description: '' }]);
  const [gpsEntries, setGpsEntries] = useState([{ timestamp: '', lat: '', lng: '', description: '' }]);
  const [callEntries, setCallEntries] = useState([{ timestamp: '', number: '', type: 'incoming', duration: '' }]);
  const [result, setResult] = useState<any>(null);

  const mutation = useMutation({
    mutationFn: () => apiClient.client.post(`/timeline/case/${caseId}/correlate`, {
      case_id: caseId,
      cctv_timestamps: cctvEntries.filter(e => e.timestamp),
      gps_logs: gpsEntries.filter(e => e.timestamp && e.lat),
      call_logs: callEntries.filter(e => e.timestamp && e.number),
      mobile_metadata: [], location_history: [],
    }),
    onSuccess: (data: any) => { setResult(data.data); toast.success('Digital evidence correlated!'); },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Correlation failed'),
  });

  const handleCorrelate = () => mutation.mutate();

  const addRow = (setter: any, template: any) => setter((p: any[]) => [...p, { ...template }]);
  const removeRow = (setter: any, i: number) => setter((p: any[]) => p.filter((_, idx) => idx !== i));
  const updateRow = (setter: any, i: number, field: string, val: string) =>
    setter((p: any[]) => p.map((r, idx) => idx === i ? { ...r, [field]: val } : r));

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Zap className="w-5 h-5 text-indigo-400" />Correlate Digital Evidence</DialogTitle></DialogHeader>

        {result ? (
          <div className="space-y-4">
            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
              <p className="text-sm font-medium text-green-400 mb-1">Correlation Complete</p>
              <p className="text-xs text-muted-foreground">{result.summary}</p>
              <div className="flex gap-4 mt-2 text-xs">
                <span className="text-muted-foreground">{result.unified_timeline?.length || 0} events unified</span>
                <span className="text-amber-400">{result.missing_intervals?.length || 0} gaps detected</span>
                <span className="text-red-400">{result.suspicious_movements?.length || 0} suspicious movements</span>
              </div>
            </div>

            {result.missing_intervals?.length > 0 && (
              <Card><CardContent className="p-4">
                <p className="text-sm font-medium mb-2 text-amber-400">Missing Intervals</p>
                {result.missing_intervals.map((gap: any, i: number) => (
                  <div key={i} className="text-xs p-2 bg-muted rounded mb-1">
                    <p className="font-medium">{gap.gap_hours}h gap</p>
                    <p className="text-muted-foreground">{gap.from_event} → {gap.to_event}</p>
                  </div>
                ))}
              </CardContent></Card>
            )}

            <Button onClick={() => { setResult(null); onClose(); }} className="w-full">Done — Events Added to Timeline</Button>
          </div>
        ) : (
          <>
            <Tabs defaultValue="cctv">
              <TabsList className="w-full">
                <TabsTrigger value="cctv" className="flex-1">CCTV</TabsTrigger>
                <TabsTrigger value="gps" className="flex-1">GPS</TabsTrigger>
                <TabsTrigger value="calls" className="flex-1">Calls</TabsTrigger>
              </TabsList>

              <TabsContent value="cctv" className="mt-4 space-y-3">
                {cctvEntries.map((row, i) => (
                  <div key={i} className="grid grid-cols-3 gap-2 items-end">
                    <div className="space-y-1"><Label className="text-xs">Timestamp</Label><Input type="datetime-local" value={row.timestamp} onChange={e => updateRow(setCctvEntries, i, 'timestamp', e.target.value)} /></div>
                    <div className="space-y-1"><Label className="text-xs">Location</Label><Input placeholder="Camera location" value={row.location} onChange={e => updateRow(setCctvEntries, i, 'location', e.target.value)} /></div>
                    <div className="flex gap-1">
                      <div className="flex-1 space-y-1"><Label className="text-xs">Description</Label><Input placeholder="Event" value={row.description} onChange={e => updateRow(setCctvEntries, i, 'description', e.target.value)} /></div>
                      {i > 0 && <Button type="button" variant="ghost" size="icon" className="mb-0 mt-5" onClick={() => removeRow(setCctvEntries, i)}><X className="w-4 h-4" /></Button>}
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => addRow(setCctvEntries, { timestamp: '', location: '', description: '' })}><Plus className="w-3 h-3 mr-1" />Add Row</Button>
              </TabsContent>

              <TabsContent value="gps" className="mt-4 space-y-3">
                {gpsEntries.map((row, i) => (
                  <div key={i} className="grid grid-cols-4 gap-2 items-end">
                    <div className="space-y-1 col-span-2"><Label className="text-xs">Timestamp</Label><Input type="datetime-local" value={row.timestamp} onChange={e => updateRow(setGpsEntries, i, 'timestamp', e.target.value)} /></div>
                    <div className="space-y-1"><Label className="text-xs">Latitude</Label><Input placeholder="40.7128" value={row.lat} onChange={e => updateRow(setGpsEntries, i, 'lat', e.target.value)} /></div>
                    <div className="flex gap-1">
                      <div className="flex-1 space-y-1"><Label className="text-xs">Longitude</Label><Input placeholder="-74.0060" value={row.lng} onChange={e => updateRow(setGpsEntries, i, 'lng', e.target.value)} /></div>
                      {i > 0 && <Button type="button" variant="ghost" size="icon" className="mt-5" onClick={() => removeRow(setGpsEntries, i)}><X className="w-4 h-4" /></Button>}
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => addRow(setGpsEntries, { timestamp: '', lat: '', lng: '', description: '' })}><Plus className="w-3 h-3 mr-1" />Add Row</Button>
              </TabsContent>

              <TabsContent value="calls" className="mt-4 space-y-3">
                {callEntries.map((row, i) => (
                  <div key={i} className="grid grid-cols-4 gap-2 items-end">
                    <div className="space-y-1 col-span-2"><Label className="text-xs">Timestamp</Label><Input type="datetime-local" value={row.timestamp} onChange={e => updateRow(setCallEntries, i, 'timestamp', e.target.value)} /></div>
                    <div className="space-y-1"><Label className="text-xs">Number</Label><Input placeholder="+1-555-0123" value={row.number} onChange={e => updateRow(setCallEntries, i, 'number', e.target.value)} /></div>
                    <div className="flex gap-1">
                      <div className="flex-1 space-y-1"><Label className="text-xs">Duration</Label><Input placeholder="5m 30s" value={row.duration} onChange={e => updateRow(setCallEntries, i, 'duration', e.target.value)} /></div>
                      {i > 0 && <Button type="button" variant="ghost" size="icon" className="mt-5" onClick={() => removeRow(setCallEntries, i)}><X className="w-4 h-4" /></Button>}
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => addRow(setCallEntries, { timestamp: '', number: '', type: 'incoming', duration: '' })}><Plus className="w-3 h-3 mr-1" />Add Row</Button>
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={handleCorrelate} loading={mutation.isPending} className="bg-indigo-600 hover:bg-indigo-700"><Zap className="w-4 h-4 mr-2" />Correlate & Add to Timeline</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
