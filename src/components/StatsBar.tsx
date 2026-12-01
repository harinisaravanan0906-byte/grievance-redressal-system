import { useEffect, useState } from 'react';
import { CheckCircle2, FolderOpen, Inbox, XCircle } from 'lucide-react';
import { grievanceStats, type GrievanceStats as Stats } from '@/lib/supabase';

const CARDS = [
  { key: 'total', label: 'Total filed', icon: Inbox, classes: 'bg-slate-900 text-white' },
  { key: 'open', label: 'Open cases', icon: FolderOpen, classes: 'bg-white text-slate-900 border border-slate-200' },
  { key: 'resolved', label: 'Resolved', icon: CheckCircle2, classes: 'bg-white text-slate-900 border border-slate-200' },
  { key: 'rejected', label: 'Rejected', icon: XCircle, classes: 'bg-white text-slate-900 border border-slate-200' },
] as const;

export default function StatsBar() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await grievanceStats();
        if (!cancelled) setStats(s);
      } catch {
        if (!cancelled) setStats(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {CARDS.map(({ key, label, icon: Icon, classes }) => (
        <div key={key} className={`rounded-2xl p-5 shadow-sm ${classes}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${key === 'total' ? 'text-slate-300' : 'text-slate-500'}`}>
              {label}
            </span>
            <Icon className={`h-4 w-4 ${key === 'total' ? 'text-slate-400' : 'text-slate-400'}`} />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums">{stats ? stats[key] : '—'}</p>
        </div>
      ))}
    </div>
  );
}
