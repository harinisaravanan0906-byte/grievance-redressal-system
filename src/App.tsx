import { useState } from 'react';
import { Flag, Search, Scale } from 'lucide-react';
import SubmitForm from '@/components/SubmitForm';
import TrackPanel from '@/components/TrackPanel';
import StatsBar from '@/components/StatsBar';
import StaffConsole from '@/components/StaffConsole';

type Tab = 'track' | 'submit' | 'staff';

const TABS: { id: Tab; label: string }[] = [
  { id: 'track', label: 'Track Status' },
  { id: 'submit', label: 'File a Grievance' },
  { id: 'staff', label: 'Staff Console' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('submit');
  const [trackedCode, setTrackedCode] = useState<string | null>(null);
  const [trackInput, setTrackInput] = useState('');
  const [trackError, setTrackError] = useState<string | null>(null);

  function goToTrack(code: string) {
    setTrackedCode(code);
    setTrackInput(code);
    setTrackError(null);
    setTab('track');
  }

  function handleTrackSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = trackInput.trim();
    if (!code) {
      setTrackError('Please enter your ticket code.');
      return;
    }
    if (!/^grv-[a-z0-9]{6}$/i.test(code)) {
      setTrackError('Ticket codes look like GRV-4F7K2M (GRV- followed by 6 characters).');
      return;
    }
    setTrackError(null);
    setTrackedCode(code);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Scale className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-bold leading-tight">Grievance Redressal</p>
              <p className="text-xs text-slate-500">Civic complaints &amp; resolution tracking</p>
            </div>
          </div>
          <nav className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition sm:px-4 ${
                  tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {tab === 'track' && (
          <div className="space-y-6">
            <form onSubmit={handleTrackSubmit} className="mx-auto max-w-xl">
              <label htmlFor="track-code" className="mb-2 block text-center text-sm font-medium text-slate-700">
                Enter your ticket code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="track-code"
                    value={trackInput}
                    onChange={(e) => setTrackInput(e.target.value)}
                    placeholder="GRV-4F7K2M"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 font-mono text-sm uppercase outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  Track
                </button>
              </div>
              {trackError && <p className="mt-2 text-center text-sm text-rose-700">{trackError}</p>}
            </form>
            {trackedCode ? (
              <TrackPanel ticketCode={trackedCode} />
            ) : (
              <p className="text-center text-sm text-slate-500">
                Enter the code you received when filing your grievance to see its current status and full update history.
              </p>
            )}
          </div>
        )}

        {tab === 'submit' && (
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="text-center">
              <h1 className="text-2xl font-bold sm:text-3xl">File a grievance</h1>
              <p className="mt-2 text-sm text-slate-500">
                Describe your complaint and receive a ticket code to track its resolution.
              </p>
            </div>
            <SubmitForm onSubmitted={goToTrack} />
          </div>
        )}

        {tab === 'staff' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Flag className="h-4 w-4" /> Update statuses and post notes that complainants see instantly.
            </div>
            <StaffConsole />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        Grievance Redressal System &middot; Every complaint receives a ticket code and a public progress trail.
      </footer>
    </div>
  );
}
