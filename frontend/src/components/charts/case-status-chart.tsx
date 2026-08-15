'use client';

interface Props {
  data: {
    pending: number;
    under_review: number;
    active: number;
    closed: number;
    rejected: number;
  };
}

const STATUS_CONFIG = [
  { key: 'pending',      label: 'Pending',      color: 'bg-amber-500' },
  { key: 'under_review', label: 'Under Review',  color: 'bg-blue-500'  },
  { key: 'active',       label: 'Active',        color: 'bg-green-500' },
  { key: 'closed',       label: 'Closed',        color: 'bg-slate-500' },
  { key: 'rejected',     label: 'Rejected',      color: 'bg-red-500'   },
];

export function CaseStatusChart({ data }: Props) {
  const total = Object.values(data).reduce((a, b) => a + b, 0);
  const max = Math.max(...Object.values(data), 1);

  return (
    <div className="space-y-3">
      {STATUS_CONFIG.map(({ key, label, color }) => {
        const value = data[key as keyof typeof data] ?? 0;
        const pct = total === 0 ? 0 : Math.round((value / max) * 100);
        return (
          <div key={key} className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground w-24 flex-shrink-0 text-right">{label}</span>
            <div className="flex-1 h-5 bg-muted/40 rounded overflow-hidden">
              <div
                className={`h-full ${color} opacity-80 rounded transition-all duration-500`}
                style={{ width: `${pct}%`, minWidth: value > 0 ? '4px' : '0' }}
              />
            </div>
            <span className="text-xs font-medium text-foreground w-5 text-right tabular-nums">{value}</span>
          </div>
        );
      })}
      {total === 0 && (
        <p className="text-xs text-muted-foreground text-center py-2">No case data yet</p>
      )}
    </div>
  );
}
