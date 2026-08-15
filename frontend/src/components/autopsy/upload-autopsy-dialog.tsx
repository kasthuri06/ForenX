'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, FileText } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiClient } from '@/lib/api';
import { formatFileSize } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Props { open: boolean; onClose: () => void; caseId: string; }

export function UploadAutopsyDialog({ open, onClose, caseId }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [textContent, setTextContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [tab, setTab] = useState('file');

  const onDrop = useCallback((accepted: File[]) => { if (accepted[0]) setFile(accepted[0]); }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, maxFiles: 1,
    accept: { 'application/pdf': ['.pdf'], 'image/*': ['.jpg', '.jpeg', '.png'] }
  });

  const handleSubmit = async () => {
    if (tab === 'file' && !file) { toast.error('Please select a file'); return; }
    if (tab === 'text' && !textContent.trim()) { toast.error('Please enter report text'); return; }
    setIsLoading(true);
    try {
      await apiClient.uploadAutopsyReport(caseId, tab === 'file' ? file! : undefined, tab === 'text' ? textContent : undefined);
      toast.success('Autopsy report uploaded. AI analysis started...');
      setFile(null); setTextContent('');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Upload failed');
    } finally { setIsLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Upload Autopsy Report</DialogTitle></DialogHeader>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full">
            <TabsTrigger value="file" className="flex-1">PDF / Image</TabsTrigger>
            <TabsTrigger value="text" className="flex-1">Plain Text</TabsTrigger>
          </TabsList>

          <TabsContent value="file" className="mt-4">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${isDragActive ? 'border-indigo-500 bg-indigo-500/5' : 'border-border hover:border-indigo-500/50'}`}
            >
              <input {...getInputProps()} />
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <FileText className="w-8 h-8 text-indigo-400" />
                  <div className="text-left">
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                  </div>
                  <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }}><X className="w-4 h-4 text-muted-foreground hover:text-red-400" /></button>
                </div>
              ) : (
                <div>
                  <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm font-medium">Drop autopsy report PDF here</p>
                  <p className="text-xs text-muted-foreground mt-1">Scanned PDFs supported — OCR will be applied automatically</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="text" className="mt-4">
            <div className="space-y-1.5">
              <Label>Autopsy Report Text</Label>
              <Textarea
                value={textContent}
                onChange={e => setTextContent(e.target.value)}
                placeholder="Paste or type the full autopsy report text here..."
                rows={10}
                className="font-mono text-xs"
              />
              <p className="text-xs text-muted-foreground">{textContent.length} characters</p>
            </div>
          </TabsContent>
        </Tabs>

        <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
          <p className="text-xs text-amber-400">AI analysis will start automatically. Processing time: 10–60 seconds depending on document length.</p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} loading={isLoading} className="bg-indigo-600 hover:bg-indigo-700">
            Upload & Analyze
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
