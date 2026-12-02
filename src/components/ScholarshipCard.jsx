import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Calendar,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ShieldCheck,
  StickyNote,
  Globe,
} from 'lucide-react';

const STATUS_OPTIONS = ['Not Started', 'Saved', 'In Progress', 'Applied', 'Won'];

const STATUS_COLORS = {
  'Not Started': 'bg-slate-100 text-slate-700 border-slate-200',
  Saved: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Progress': 'bg-amber-50 text-amber-800 border-amber-200',
  Applied: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Won: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function getLikelihoodStyle(score) {
  if (score >= 80) {
    return {
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      bar: 'bg-emerald-500',
      text: 'text-emerald-700',
    };
  }
  if (score >= 65) {
    return {
      badge: 'bg-teal-50 text-teal-800 border-teal-200',
      bar: 'bg-teal-500',
      text: 'text-teal-700',
    };
  }
  if (score >= 48) {
    return {
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      bar: 'bg-amber-500',
      text: 'text-amber-700',
    };
  }
  return {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    bar: 'bg-slate-400',
    text: 'text-slate-600',
  };
}

function formatDaysUntil(deadline) {
  if (!deadline || deadline === 'Automatic') return { label: 'Automatic Review', urgent: false, auto: true };
  if (deadline === 'Rolling') return { label: 'Rolling Deadline', urgent: false, auto: false };
  const target = new Date(deadline + 'T23:59:59');
  const now = new Date();
  const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  if (diffDays <= 30 && diffDays >= 0) {
    return { label: `Due ${deadline} (${diffDays}d left)`, urgent: true, auto: false };
  }
  return { label: `Due ${deadline}`, urgent: false, auto: false };
}

export default function ScholarshipCard({ scholarship, onUpdateTracking }) {
  const [showChecks, setShowChecks] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [noteDraft, setNoteDraft] = useState(scholarship.tracking?.notes || '');
  const [savingNote, setSavingNote] = useState(false);

  const { eligibility, scoring, tracking } = scholarship;
  const style = getLikelihoodStyle(scoring.likelihoodScore);
  const deadlineInfo = formatDaysUntil(scholarship.deadline);

  const handleStatusChange = async (e) => {
    const nextStatus = e.target.value;
    await onUpdateTracking(scholarship.id, { status: nextStatus, notes: noteDraft });
  };

  const handleSaveNote = async () => {
    setSavingNote(true);
    await onUpdateTracking(scholarship.id, { status: tracking?.status || 'Not Started', notes: noteDraft });
    setSavingNote(false);
  };

  return (
    <article className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-150 overflow-hidden">
      <div className="p-5 sm:p-6">
        {/* Top Row: Title & Amount / Likelihood */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
                {scholarship.category}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                {scholarship.applicationType}
              </span>
              {scholarship.verificationStatus === 'live_verified' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  <Globe className="w-3 h-3" />
                  Live Verified
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                Posted {scholarship.postedDate}
              </span>
            </div>

            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {scholarship.title}
            </h3>
            <p className="text-sm font-medium text-slate-500 mt-0.5">{scholarship.provider}</p>
            <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">{scholarship.description}</p>
          </div>

          {/* Right Metrics Box */}
          <div className="flex sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3 shrink-0 lg:min-w-[210px] bg-slate-50/80 lg:bg-transparent p-3.5 lg:p-0 rounded-xl border border-slate-100 lg:border-0">
            <div className="lg:text-right">
              <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ${Number(scholarship.amount).toLocaleString()}
              </div>
              {scholarship.amountDisplay &&
                scholarship.amountDisplay !== `$${Number(scholarship.amount).toLocaleString()}` && (
                  <div className="text-xs text-slate-500 mt-0.5">{scholarship.amountDisplay}</div>
                )}
            </div>

            {/* Likelihood / Achievability Meter */}
            <div className="w-44 lg:w-48">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-slate-600">Likelihood</span>
                <span className={`font-bold ${style.text}`}>
                  {scoring.likelihoodScore}% · {scoring.tier}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                  style={{ width: `${scoring.likelihoodScore}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Why You're a Strong Fit */}
        {scoring.matchReasons?.length > 0 && (
          <div className="mt-4 bg-emerald-50/60 border border-emerald-200/70 rounded-xl px-4 py-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              Why You&apos;re a Strong Match
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1">
              {scoring.matchReasons.map((reason, idx) => (
                <li key={idx} className="text-xs text-emerald-950/90 flex items-start gap-1.5 leading-snug">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Meta Row: Deadline + Eligibility Check Toggle */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                deadlineInfo.auto
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : deadlineInfo.urgent
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              {deadlineInfo.label}
            </span>

            <button
              type="button"
              onClick={() => setShowChecks((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Verified Eligible ({eligibility.passedCount}/{eligibility.totalChecks} checks)
              {showChecks ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setShowNotes((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                noteDraft
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" />
              {noteDraft ? 'Notes' : 'Add Note'}
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Application status"
              value={tracking?.status || 'Not Started'}
              onChange={handleStatusChange}
              className={`text-xs font-semibold rounded-lg px-2.5 py-1.5 border cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500/30 ${
                STATUS_COLORS[tracking?.status || 'Not Started']
              }`}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-white text-slate-900">
                  {opt}
                </option>
              ))}
            </select>

            <a
              href={scholarship.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-rose-700 text-white transition shadow-xs"
            >
              Official Page
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Expandable Eligibility Audit */}
        {showChecks && (
          <div className="mt-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-xs font-bold text-slate-700 mb-2">
              Strict Eligibility Verification Breakdown
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {eligibility.checks.map((c, i) => (
                <div
                  key={i}
                  className="flex items-start gap-1.5 text-xs bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/70"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-800">{c.rule}:</span>{' '}
                    <span className="text-slate-600">{c.reason}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Expandable Notes */}
        {showNotes && (
          <div className="mt-3.5 p-3.5 rounded-xl bg-amber-50/50 border border-amber-200/70">
            <label className="block text-xs font-semibold text-amber-900 mb-1.5">
              Personal Application Notes (deadlines, references, essay ideas)
            </label>
            <div className="flex gap-2">
              <textarea
                rows={2}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="e.g., Ask ECE prof for SURE/NSERC supervision before Jan 20..."
                className="flex-1 text-xs rounded-lg border border-amber-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
              />
              <button
                type="button"
                onClick={handleSaveNote}
                disabled={savingNote}
                className="self-end px-3 py-2 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition cursor-pointer disabled:opacity-60"
              >
                {savingNote ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
