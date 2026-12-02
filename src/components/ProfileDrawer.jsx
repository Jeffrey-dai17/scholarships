import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Save, GraduationCap, Briefcase, Award } from 'lucide-react';

const PROVINCES = [
  'Ontario',
  'Quebec',
  'British Columbia',
  'Alberta',
  'Manitoba',
  'Saskatchewan',
  'Nova Scotia',
  'New Brunswick',
  'Newfoundland and Labrador',
  'Prince Edward Island',
];

const EQUITY_OPTIONS = [
  'Indigenous',
  'Persons with Disabilities',
  '2SLGBTQ+',
  'Visible Minority / Racialized',
];

export default function ProfileDrawer({ open, profile, onClose, onSave, onReset }) {
  const [form, setForm] = useState(profile || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) setForm(profile);
  }, [profile, open]);

  if (!open) return null;

  const toggleEquity = (group) => {
    const current = form.equityGroups || [];
    const next = current.includes(group)
      ? current.filter((g) => g !== group)
      : [...current, group];
    setForm({ ...form, equityGroups: next });
  };

  const toggleLanguage = (lang) => {
    const current = form.languages || [];
    const next = current.includes(lang)
      ? current.filter((l) => l !== lang)
      : [...current, lang];
    setForm({ ...form, languages: next });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Your Eligibility Profile</h2>
            <p className="text-xs text-slate-500">
              Pre-filled from your McGill resume. Changes immediately re-run all eligibility checks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Core Academic Info */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-rose-600" />
              Academic &amp; Personal Details
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">CGPA (/4.00)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="4.0"
                  value={form.gpa ?? 3.89}
                  onChange={(e) => setForm({ ...form, gpa: parseFloat(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
                <input
                  type="number"
                  min="15"
                  max="60"
                  value={form.age ?? 18}
                  onChange={(e) => setForm({ ...form, age: parseInt(e.target.value, 10) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Year of Study</label>
                <select
                  value={form.yearOfStudy ?? 2}
                  onChange={(e) => setForm({ ...form, yearOfStudy: parseInt(e.target.value, 10) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value={1}>Year 1 (U0/U1)</option>
                  <option value={2}>Year 2 (U1/U2)</option>
                  <option value={3}>Year 3 (U2/U3)</option>
                  <option value={4}>Year 4 (Final Year)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  value={form.gender || 'male'}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="non-binary">Non-Binary</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Citizenship</label>
                <select
                  value={form.citizenship || 'Canadian Citizen'}
                  onChange={(e) => setForm({ ...form, citizenship: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="Canadian Citizen">Canadian Citizen</option>
                  <option value="Permanent Resident">Permanent Resident</option>
                  <option value="International Student">International Student</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Home Province</label>
                <select
                  value={form.homeProvince || 'Ontario'}
                  onChange={(e) => setForm({ ...form, homeProvince: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">University</label>
                <input
                  type="text"
                  value={form.university || 'McGill University'}
                  onChange={(e) => setForm({ ...form, university: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Major</label>
                <input
                  type="text"
                  value={form.major || 'Computer Engineering'}
                  onChange={(e) => setForm({ ...form, major: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Additional Eligibility Criteria
            </h3>

            <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.hasFinancialNeed)}
                onChange={(e) => setForm({ ...form, hasFinancialNeed: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <div>
                <div className="text-sm font-semibold text-slate-800">
                  Include Financial-Need Bursaries (OSAP / McGill SSAO)
                </div>
                <div className="text-xs text-slate-500">
                  Enable if you qualify for government student aid / demonstrated financial need.
                </div>
              </div>
            </label>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1.5">Languages Spoken</div>
              <div className="flex flex-wrap gap-2">
                {['English', 'French'].map((lang) => {
                  const active = (form.languages || []).includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                        active
                          ? 'bg-rose-50 text-rose-700 border-rose-300'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {lang} {active ? '✓' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1.5">
                Optional Equity / Demographic Categories (Leave unchecked if not applicable)
              </div>
              <div className="flex flex-wrap gap-2">
                {EQUITY_OPTIONS.map((group) => {
                  const active = (form.equityGroups || []).includes(group);
                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() => toggleEquity(group)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                        active
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {group} {active ? '✓' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Resume Highlights Summary */}
          <div className="space-y-2.5 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-rose-600" />
              Resume Signals Used for Likelihood Scoring
            </h3>
            <div className="bg-slate-50 rounded-xl p-3.5 text-xs text-slate-700 space-y-2 border border-slate-200/80">
              <div className="flex items-start gap-2">
                <Award className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Experience:</strong> IT Developer @ Canada Revenue Agency (External Fraud Management)
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Award className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Leadership:</strong> McHacks Experience Team Lead (700 participants), Compete_McGill &amp; GDG McGill
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Award className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Projects:</strong> Chinatown Online (React/Node/Socket.IO), Dishly Recipe Match (CUhacking), Arduino Claw Machine
                </div>
              </div>
            </div>
          </div>
        </form>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={async () => {
              await onReset();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Resume Defaults
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-rose-700 hover:bg-rose-800 text-white shadow-xs cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save & Re-Verify'}
          </button>
        </div>
      </div>
    </div>
  );
}
