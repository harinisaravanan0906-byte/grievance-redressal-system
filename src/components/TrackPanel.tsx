import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { formatDate, statusMeta, STATUSES, type Status } from '@/lib/status';
import { trackGrievance, type Grievance } from '@/lib/supabase';

const FLOW_STEPS: Status[] = ['submitted', 'in_review', 'in_progress', 'resolved'];

function TicketHeader({ grievance }: { grievance: Grievance }) {
  const meta = statusMeta(grievance.status);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ticket</p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">{grievance.ticketCode}</p>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">{grievance.title}</h3>
          <p className="mt-1 text-sm text-slate-600">
            {grievance.category} &middot; Filed by {grievance.submitterName} on {formatDate(grievance.createdAt)}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${meta.chip}`}>{meta.label}</span>
      </div>
    </div>
  );
}

function ProgressFlow({ status }: { status: string }) {
  const rejected = status === 'rejected';
  const currentIdx = FLOW_STEPS.indexOf(status as Status);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h4 className="text-sm font-semibold text-slate-900">Progress</h4>
      {rejected ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-rose-700">
          <XCircle className="h-4 w-4" /> This grievance was rejected after review. See the timeline for details.
        </p>
      ) : (
        <ol className="mt-4 space-y-0">
          {FLOW_STEPS.map((step, i) => {
            const meta = statusMeta(step);
            const done = currentIdx >= i;
            const isCurrent = currentIdx === i;
            return (
              <li key={step} className="relative flex gap-4 pb-5 last:pb-0">
                {i < FLOW_STEPS.length - 1 && (
                  <span
                    className={`absolute left-[9px] top-5 h-full w-0.5 ${done && currentIdx > i ? meta.bar : 'bg-slate-200'}`}
                  />
                )}
                <span
                  className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    done ? `${meta.bar} ring-4 ring-white` : 'border-2 border-slate-300 bg-white'
                  }`}
                >
                  {done && <CheckCircle2 className="h-4 w-4 text-white" />}
                </span>
                <div>
                  <p className={`text-sm font-medium ${done ? 'text-slate-900' : 'text-slate-500'}`}>{meta.label}</p>
                  {isCurrent && <p className="text-xs text-slate-500">{meta.description}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function Timeline({ grievance }: { grievance: Grievance }) {
  const updates = [...grievance.updates].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h4 className="text-sm font-semibold text-slate-900">Updates</h4>
      <ol className="mt-4 space-y-4">
        {updates.map((u) => {
          const meta = statusMeta(u.status);
          return (
            <li key={u.id} className="flex gap-3">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${meta.chip}`}>{meta.label}</span>
                  <span className="text-xs text-slate-400">{formatDate(u.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{u.note}</p>
              </div>
            </li>
          );
        })}
        {updates.length === 0 && (
          <li className="flex items-center gap-2 text-sm text-slate-500">
            <Clock className="h-4 w-4" /> No updates yet.
          </li>
        )}
      </ol>
    </div>
  );
}

function DescriptionCard({ grievance }: { grievance: Grievance }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h4 className="text-sm font-semibold text-slate-900">Complaint details</h4>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{grievance.description}</p>
    </div>
  );
}

export default function TrackPanel({ ticketCode }: { ticketCode: string }) {
  const [grievance, setGrievance] = useState<Grievance | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setGrievance(null);
    setError(null);
    (async () => {
      try {
        const result = await trackGrievance(ticketCode);
        if (cancelled) return;
        if (!result) {
          setError(`No grievance found with code "${ticketCode}". Double-check the code and try again.`);
          return;
        }
        setGrievance(result);
      } catch {
        if (!cancelled) setError('Something went wrong while fetching this grievance. Please try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ticketCode]);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">{error}</div>
    );
  }

  if (!grievance) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-40 rounded bg-slate-200" />
          <div className="h-4 w-64 rounded bg-slate-100" />
          <div className="h-4 w-52 rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <TicketHeader grievance={grievance} />
        <ProgressFlow status={grievance.status} />
      </div>
      <div className="space-y-4">
        <Timeline grievance={grievance} />
        <DescriptionCard grievance={grievance} />
      </div>
    </div>
  );
}
