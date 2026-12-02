import React, { useState } from 'react';
import { X, PlusCircle } from 'lucide-react';

export default function AddScholarshipModal({ open, onClose, onAdd }) {
  const [form, setForm] = useState({
    title: '',
    provider: '',
    amount: 2000,
    deadline: '2027-04-30',
    category: 'National Engineering & Tech',
    poolScope: 'national_stem',
    applicationType: 'Short Application',
    url: '',
    description: '',
    minGpa: 3.0,
    gender: 'any',
    university: 'Any Canadian University',
    requiresFinancialNeed: false,
  });
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.provider.trim()) return;
    setSubmitting(true);
    await onAdd(form);
    setSubmitting(false);
    setForm({
      ...form,
      title: '',
      provider: '',
      url: '',
      description: '',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Add &amp; Verify a Scholarship</h2>
            <p className="text-xs text-slate-500">
              Automatically checked against your strict eligibility rules and scored for likelihood.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Scholarship Title *</label>
            <input
              required
              type="text"
              placeholder="e.g., Quebec Engineering Innovation Award"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Provider / Organization *</label>
              <input
                required
                type="text"
                placeholder="e.g., McGill / IEEE / RBC"
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Award Amount ($ CAD)</label>
              <input
                type="number"
                min="100"
                step="100"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Deadline</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Minimum GPA</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="4.0"
                value={form.minGpa}
                onChange={(e) => setForm({ ...form, minGpa: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender Restriction</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="any">Open to All</option>
                <option value="male">Male Only</option>
                <option value="female">Female Only (will auto-block)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Applicant Pool Scope</label>
              <select
                value={form.poolScope}
                onChange={(e) => setForm({ ...form, poolScope: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="departmental">McGill / ECE Only</option>
                <option value="regional">Ontario / Regional</option>
                <option value="national_stem">National STEM / Eng</option>
                <option value="national_open">National General</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Official URL</label>
            <input
              type="url"
              placeholder="https://..."
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Short Description</label>
            <textarea
              rows={2}
              placeholder="Key requirements or notes..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.requiresFinancialNeed}
              onChange={(e) => setForm({ ...form, requiresFinancialNeed: e.target.checked })}
              className="rounded border-slate-300"
            />
            Requires demonstrated financial need
          </label>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-rose-700 hover:bg-rose-800 text-white cursor-pointer disabled:opacity-60"
            >
              <PlusCircle className="w-4 h-4" />
              {submitting ? 'Verifying...' : 'Add & Check Eligibility'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
