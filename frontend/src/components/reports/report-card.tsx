'use client';

import { FileText, Download, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatFileSize } from '@/lib/utils';
import type { Report } from '@/types';

interface Props {
  report: Report;
  downloadUrl: string;
}

export function ReportCard({ report, downloadUrl }: Props) {
  const statusConfig = {
    completed: { icon: CheckCircle, color: 'text-green-400', variant: 'success' as const },
    generating: { icon: Loader2, color: 'text-indigo-400 animate-spin', variant: 'info' as const },
    failed: { icon: XCircle, color: 'text-red-400', variant: 'danger' as const },
  };
  const s = statusConfig[report.status as keyof typeof statusConfig] || statusConfig.generating;
  const StatusIcon = s.icon;

  return (
    <Card className="hover:border-indigo-500/30 transition-all">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-red-400" />
            </div>
            <div className="overflow-hidden">
              <div className="flex items-center gap-2">
                <p className="font-medium truncate">{report.title}</p>
                <Badge variant={s.variant}>{report.status}</Badge>
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">{report.file_name}</p>
              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                {report.file_size && <span>{formatFileSize(report.file_size)}</span>}
                <span>{formatDateTime(report.created_at)}</span>
              </div>
              {/* Sections */}
              <div className="flex flex-wrap gap-1 mt-2">
                {((report.metadata?.sections as string[]) || []).map((sec: string) => (
                  <span key={sec} className="text-xs px-1.5 py-0.5 rounded bg-muted/80 capitalize">
                    {sec.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {report.status === 'generating' && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="w-3 h-3 animate-spin" />
                Generating…
              </div>
            )}
            {report.status === 'completed' && (
              <a href={downloadUrl} target="_blank" rel="noreferrer">
                <Button variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-1.5" />PDF
                </Button>
              </a>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
