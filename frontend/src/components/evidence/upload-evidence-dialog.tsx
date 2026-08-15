'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useQueryClient } from '@tanstack/react-query';
import { Upload, X, File } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiClient } from '@/lib/api';
import { formatFileSize } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Props { open: boolean; onClose: () => void; caseId: string; }

export function UploadEvidenceDialog({ open, onClose, caseId }: Props) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) {
      setFile(accepted[0]);
      if (!title) setTitle(accepted[0].name.replace(/\.[^/.]+$/, ''));
    }
  }, [title]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, maxFiles: 1,
    accept: { 'application/pdf': ['.pdf'], 'image/*': ['.jpg', '.jpeg', '.png'], 'text/plain': ['.txt'], 'text/csv': ['.csv'] }
  });

  const handleUpload = async () => {
    if (!file || !title.trim()) { toast.error('File and title are required'); return; }
    setIsLoading(true);
    try {
      const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
      await apiClient.uploadEvidence(caseId, file, title, description || undefined, tagList);
      qc.invalidateQueries({ queryKey: ['evidence'] });
      toast.success('Evidence uploaded successfully');
      setFile(null); setTitle(''); setDescription(''); setTags('');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Upload failed');
    } finally { setIsLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Upload Evidence</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${isDragActive ? 'border-indigo-500 bg-indigo-500/5' : 'border-border hover:border-indigo-500/50'}`}
          >
            <input {...getInputProps()} />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <File className="w-8 h-8 text-indigo-400" />
                <div className="text-left">
                  <p className="font-medium text-sm">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                </div>
                <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }} className="ml-2 text-muted-foreground hover:text-red-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm font-medium">Drop file here or click to select</p>
                <p className="text-xs text-muted-foreground mt-1">PDF, Images (JPG, PNG), Text, CSV — max 50MB</p>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Title *</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Evidence title" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Description of this evidence..." rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label>Tags <span className="text-muted-foreground text-xs">(comma-separated)</span></Label>
            <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="forensic, scene, physical" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleUpload} loading={isLoading} disabled={!file || !title.trim()} className="bg-indigo-600 hover:bg-indigo-700">Upload</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
