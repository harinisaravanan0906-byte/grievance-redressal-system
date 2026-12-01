import { useState } from 'react';
import { KeyRound, Loader2, Plus, Search } from 'lucide-react';
import { addGrievanceUpdate, trackGrievance, verifyStaffPasscode, type Grievance } from '@/lib/supabase';
import { STATUSES, statusMeta, type Status } from '@/lib/status';

export default function StaffConsole() {
  const [unlocked, setUnlocked] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [ticketCode, setTicketCode] = useState('');
  const [loaded, setLoaded] = useState<Grievance | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('in_review');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setChecking(true);
    try {
      const ok = await verifyStaffPasscode(passcode);
      if (ok) {
        setUnlocked(true);
      } else {
        setError('Incorrect passcode.');
      }
    } catch {
      setError('Could not verify the passcode. Please try again.');
    } finally {
      setChecking(false);
    }
  }

  async function handleLoad(e: React.FormEvent) {
    e.preventDefault();
    setLoadError(null);
    setLoaded(null);
    setSavedMsg(null);
    try {
      const g = await trackGrievance(ticketCode);
      if (!g) {
        setLoadError(`No grievance found with code "${ticketCode.trim()}".`);
        return;
      }
      setLoaded(g);
      setStatus(g.status as Status);
    } catch {
      setLoadError('Could not load this grievance. Please try again.');
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!loaded) return;
    setSaving(true);
    setSavedMsg(null);
    setLoadError(null);
    try {
      await addGrievanceUpdate(loaded.ticketCode, status, note.trim() || 'Status updated by the redressal team.', passcode);
      const refreshed = await trackGrievance(loaded.ticketCode);
      setLoaded(refreshed);
      setNote('');
      setSavedMsg('Update posted. The complainant will see it on the tracking page.');
    } catch {
      setLoadError('Could not save the update. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (!unlocked) {
    return (
      <form onSubmit={handleUnlock} className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-semibold text-slate-900">Staff console</h3>
            <p className="text-xs text-slate-500">Enter the staff passcode to continue.</p>
          </div>
        </div>
        {error && <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <input
          type="password"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="Passcode"
          className="mt-4 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
        />
        <button
          type="submit"
          disabled={checking || !passcode}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
        >
          {checking && <Loader2 className="h-4 w-4 animate-spin" />}
          Unlock
        </button>
      </form>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form onSubmit={handleLoad} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-semibold text-slate-900">Find a grievance</h3>
        <p className="mt-1 text-sm text-slate-500">Enter the ticket code from the complaint.</p>
        <div className="mt-4 flex gap-2">
          <input
            value={ticketCode}
            onChange={(e) => setTicketCode(e.target.value)}
            placeholder="GRV-XXXXXX"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm uppercase outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            <Search className="h-4 w-4" /> Load
          </button>
        </div>
        {loadError && <p className="mt-3 text-sm text-rose-700">{loadError}</p>}
      </form>

      {loaded && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:row-span-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-sm font-bold text-slate-900">{loaded.ticketCode}</p>
              <h3 className="mt-1 font-semibold text-slate-900">{loaded.title}</h3>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusMeta(loaded.status).chip}`}>
              {statusMeta(loaded.status).label}
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            {loaded.category} &middot; {loaded.submitterName}
          </p>
          <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-600">
            {loaded.description}
          </p>
          <form onSubmit={handleSave} className="mt-5 border-t border-slate-100 pt-5">
            <label htmlFor="staff-status" className="block text-sm font-medium text-slate-700">
              Set new status
            </label>
            <select
              id="staff-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusMeta(s).label}
                </option>
              ))}
            </select>
            <label htmlFor="staff-note" className="mt-4 block text-sm font-medium text-slate-700">
              Note to complainant
            </label>
            <textarea
              id="staff-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="e.g. Repair crew scheduled for tomorrow morning."
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
            <button
              type="submit"
              disabled={saving}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {saving ? 'Posting...' : 'Post update'}
            </button>
            {savedMsg && <p className="mt-3 text-sm text-emerald-700">{savedMsg}</p>}
          </form>
        </div>
      )}
    </div>
  );
}
