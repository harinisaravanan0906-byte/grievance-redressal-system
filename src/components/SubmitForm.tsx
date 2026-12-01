import { useState } from 'react';
import { AlertCircle, CheckCircle2, Send } from 'lucide-react';
import { CATEGORIES, PRIORITIES, PRIORITY_META } from '@/lib/status';
import { submitGrievance } from '@/lib/supabase';

interface Props {
  onSubmitted: (ticketCode: string) => void;
}

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

export default function SubmitForm({ onSubmitted }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [priority, setPriority] = useState<string>('medium');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketCode, setTicketCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !description.trim() || !name.trim() || !email.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const code = await submitGrievance({ title, description, category, priority, submitterName: name, submitterEmail: email });
      setTicketCode(code);
      onSubmitted(code);
    } catch {
      setError('We could not submit your grievance right now. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  }

  if (ticketCode) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h3 className="mt-4 text-xl font-semibold text-emerald-900">Grievance submitted</h3>
        <p className="mt-2 text-sm text-emerald-800">
          Your complaint has been registered. Keep this ticket code to track progress and updates:
        </p>
        <p className="mt-4 inline-block rounded-xl border border-emerald-300 bg-white px-6 py-3 font-mono text-2xl font-bold tracking-wider text-emerald-900">
          {ticketCode}
        </p>
        <div className="mt-6">
          <button
            onClick={() => onSubmitted(ticketCode)}
            className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            Track this grievance
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="g-title" className="mb-1.5 block text-sm font-medium text-slate-700">
            Complaint summary <span className="text-rose-500">*</span>
          </label>
          <input
            id="g-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Street light not working on 5th Avenue"
            className={inputClass}
            maxLength={150}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="g-desc" className="mb-1.5 block text-sm font-medium text-slate-700">
            Full details <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="g-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, when, and where. Include any reference numbers if relevant."
            rows={5}
            className={`${inputClass} resize-y`}
            maxLength={3000}
          />
          <p className="mt-1 text-right text-xs text-slate-400">{description.length}/3000</p>
        </div>
        <div>
          <label htmlFor="g-cat" className="mb-1.5 block text-sm font-medium text-slate-700">
            Category
          </label>
          <select id="g-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Priority</span>
          <div className="flex gap-2">
            {PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`flex-1 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  priority === p
                    ? p === 'high'
                      ? 'border-rose-300 bg-rose-50 text-rose-800'
                      : p === 'medium'
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-slate-400 bg-slate-100 text-slate-800'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                }`}
              >
                {PRIORITY_META[p].label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="g-name" className="mb-1.5 block text-sm font-medium text-slate-700">
            Your name <span className="text-rose-500">*</span>
          </label>
          <input
            id="g-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className={inputClass}
            maxLength={100}
          />
        </div>
        <div>
          <label htmlFor="g-email" className="mb-1.5 block text-sm font-medium text-slate-700">
            Email <span className="text-rose-500">*</span>
          </label>
          <input
            id="g-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
            maxLength={150}
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {submitting ? 'Submitting...' : 'Submit grievance'}
      </button>
    </form>
  );
}
