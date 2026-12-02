import React, { useEffect, useMemo, useState } from 'react';
import {
  GraduationCap,
  RefreshCw,
  UserCheck,
  ShieldCheck,
  ShieldAlert,
  Globe,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  DollarSign,
  TrendingUp,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import ScholarshipCard from './components/ScholarshipCard.jsx';
import BlockedAuditView from './components/BlockedAuditView.jsx';
import SourcesView from './components/SourcesView.jsx';
import ProfileDrawer from './components/ProfileDrawer.jsx';
import AddScholarshipModal from './components/AddScholarshipModal.jsx';

const SORT_OPTIONS = [
  { value: 'likelihood_desc', label: 'Likelihood of Getting It (Highest First)' },
  { value: 'posted_desc', label: 'Most Recently Posted' },
  { value: 'amount_desc', label: 'Award Amount (Highest First)' },
  { value: 'amount_asc', label: 'Award Amount (Lowest First)' },
  { value: 'deadline_asc', label: 'Soonest Deadline' },
  { value: 'value_effort_desc', label: 'Best Value / Effort Ratio' },
];

const CATEGORIES = [
  'All Categories',
  'McGill & ECE Internal',
  'Research (SURE / NSERC)',
  'National Engineering & Tech',
  'Leadership & Community',
  'Bilingual / French',
  'Corporate & Public Sector',
];

const APP_TYPES = [
  'All Types',
  'Automatic',
  'Short Application',
  'Research / Nomination',
  'Essay & References',
];

const LIKELIHOOD_FILTERS = [
  { value: '0', label: 'All Likelihoods' },
  { value: '80', label: 'Very High (80%+)' },
  { value: '65', label: 'High & Above (65%+)' },
  { value: '48', label: 'Moderate & Above (48%+)' },
];

const AMOUNT_FILTERS = [
  { value: '0', label: 'Any Amount' },
  { value: '1500', label: '$1,500+' },
  { value: '2500', label: '$2,500+' },
  { value: '4000', label: '$4,000+' },
  { value: '8000', label: '$8,000+' },
];

const STATUS_FILTERS = [
  'All Statuses',
  'Not Started',
  'Saved',
  'In Progress',
  'Applied',
  'Won',
];

function deadlineSortValue(deadline) {
  if (!deadline || deadline === 'Automatic') return Number.MAX_SAFE_INTEGER - 2;
  if (deadline === 'Rolling') return Number.MAX_SAFE_INTEGER - 1;
  const ts = new Date(deadline + 'T23:59:59').getTime();
  return Number.isNaN(ts) ? Number.MAX_SAFE_INTEGER : ts;
}

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('eligible'); // 'eligible' | 'blocked' | 'sources'
  const [profileOpen, setProfileOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  // Filter & Sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('likelihood_desc');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [amountFilter, setAmountFilter] = useState('0');
  const [likelihoodFilter, setLikelihoodFilter] = useState('0');
  const [appTypeFilter, setAppTypeFilter] = useState('All Types');
  const [statusFilter, setStatusFilter] = useState('All Statuses');

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  };

  const fetchScholarships = async () => {
    try {
      const res = await fetch('/api/scholarships');
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error('Failed to fetch scholarships:', err);
      showToast('Could not connect to backend API. Make sure the server is running.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScholarships();
  }, []);

  const handleRunUpdate = async () => {
    setUpdating(true);
    try {
      const res = await fetch('/api/update', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Update failed.', 'error');
      } else {
        setData(json);
        showToast(json.updateLog?.lastSummary || 'Scholarships updated!', 'success');
      }
    } catch {
      showToast('Live update failed — check network connection.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveProfile = async (nextProfile) => {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextProfile),
    });
    const json = await res.json();
    setData(json);
    showToast('Profile saved — eligibility & likelihood scores recalculated!', 'success');
  };

  const handleResetProfile = async () => {
    const res = await fetch('/api/profile/reset', { method: 'POST' });
    const json = await res.json();
    setData(json);
    showToast('Profile reset to your resume defaults.', 'success');
  };

  const handleUpdateTracking = async (id, payload) => {
    await fetch(`/api/tracking/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setData((prev) => {
      if (!prev) return prev;
      const updateList = (list) =>
        list.map((s) => (s.id === id ? { ...s, tracking: { ...s.tracking, ...payload } } : s));
      return {
        ...prev,
        eligible: updateList(prev.eligible),
        blocked: updateList(prev.blocked),
      };
    });
  };

  const handleAddCustom = async (payload) => {
    const res = await fetch('/api/scholarships/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setData(json);
    const added =
      json.eligible.find((s) => s.title === payload.title.trim()) ||
      json.blocked.find((s) => s.title === payload.title.trim());
    if (added?.eligibility?.eligible) {
      showToast(`Added "${added.title}" — Verified Eligible (${added.scoring.likelihoodScore}% likelihood)!`, 'success');
    } else {
      showToast(`"${payload.title}" failed eligibility checks and was placed in Blocked Audit.`, 'error');
    }
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'All Categories' ||
    amountFilter !== '0' ||
    likelihoodFilter !== '0' ||
    appTypeFilter !== 'All Types' ||
    statusFilter !== 'All Statuses';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All Categories');
    setAmountFilter('0');
    setLikelihoodFilter('0');
    setAppTypeFilter('All Types');
    setStatusFilter('All Statuses');
    setSortBy('likelihood_desc');
  };

  const filteredEligible = useMemo(() => {
    if (!data?.eligible) return [];
    const q = searchQuery.trim().toLowerCase();
    const minAmt = Number(amountFilter) || 0;
    const minLike = Number(likelihoodFilter) || 0;

    const filtered = data.eligible.filter((s) => {
      if (categoryFilter !== 'All Categories' && s.category !== categoryFilter) return false;
      if (appTypeFilter !== 'All Types' && s.applicationType !== appTypeFilter) return false;
      if (statusFilter !== 'All Statuses' && (s.tracking?.status || 'Not Started') !== statusFilter) return false;
      if (Number(s.amount) < minAmt) return false;
      if (s.scoring.likelihoodScore < minLike) return false;
      if (q) {
        const hay = `${s.title} ${s.provider} ${s.description} ${s.category} ${(s.matchTags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'likelihood_desc':
          return b.scoring.likelihoodScore - a.scoring.likelihoodScore || b.amount - a.amount;
        case 'posted_desc':
          return String(b.postedDate || '').localeCompare(String(a.postedDate || ''));
        case 'amount_desc':
          return b.amount - a.amount || b.scoring.likelihoodScore - a.scoring.likelihoodScore;
        case 'amount_asc':
          return a.amount - b.amount;
        case 'deadline_asc':
          return deadlineSortValue(a.deadline) - deadlineSortValue(b.deadline);
        case 'value_effort_desc':
          return b.scoring.valueEffortScore - a.scoring.valueEffortScore;
        default:
          return 0;
      }
    });
  }, [data, searchQuery, sortBy, categoryFilter, amountFilter, likelihoodFilter, appTypeFilter, statusFilter]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-rose-700 animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-700">Verifying scholarships for Jeffrey Dai...</p>
        </div>
      </div>
    );
  }

  const profile = data?.profile;
  const stats = data?.stats;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-700 text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">ScholarRadar</h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                  McGill CompEng · {profile?.gpa?.toFixed(2)} GPA
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Personalized for {profile?.name} · {profile?.citizenship} ({profile?.homeProvince} → {profile?.studyProvince})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleRunUpdate}
              disabled={updating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-rose-700 hover:bg-rose-800 text-white transition shadow-xs cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${updating ? 'animate-spin' : ''}`} />
              {updating ? 'Updating...' : 'Update Scholarships'}
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 transition cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-rose-700" />
              My Profile
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium border flex items-center justify-between ${
              toast.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-emerald-50 text-emerald-900 border-emerald-200'
            }`}
          >
            <span>{toast.msg}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer ml-4"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* KPI Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Verified Eligible</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
              {stats?.eligibleCount ?? 0}
            </div>
            <p className="text-xs text-slate-500 mt-1">100% allowed to apply</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>High Achievability</span>
              <TrendingUp className="w-4 h-4 text-teal-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
              {stats?.highLikelihoodCount ?? 0}
            </div>
            <p className="text-xs text-slate-500 mt-1">65%+ likelihood score</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Eligible Funding Pool</span>
              <DollarSign className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
              ${(stats?.totalPotentialFunding ?? 0).toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 mt-1">Across open Canadian &amp; McGill awards</p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('blocked')}
            className="text-left bg-white hover:bg-rose-50/40 rounded-2xl border border-slate-200 hover:border-rose-200 p-4 sm:p-5 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Ineligible Blocked</span>
              <ShieldAlert className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
              {stats?.blockedCount ?? 0}
            </div>
            <p className="text-xs text-rose-700 font-medium mt-1">Click to inspect audit →</p>
          </button>
        </section>

        {/* Primary View Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-1.5 bg-slate-200/70 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('eligible')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'eligible'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-rose-600" />
              Eligible Scholarships ({stats?.eligibleCount ?? 0})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('blocked')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'blocked'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              Blocked Audit ({stats?.blockedCount ?? 0})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('sources')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'sources'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-4 h-4 text-teal-600" />
              Live Sources
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-rose-700" />
            Add Custom Scholarship
          </button>
        </div>

        {/* TAB 1: ELIGIBLE SCHOLARSHIPS */}
        {activeTab === 'eligible' && (
          <div className="space-y-5">
            {/* Search, Sort & Filter Dropdown Bar */}
            <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-2xs">
              <div className="flex flex-col md:flex-row gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, provider, McGill, NSERC, bilingual, leadership..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/25 focus:border-rose-400 transition"
                  />
                </div>

                {/* Primary Sort Dropdown */}
                <div className="flex items-center gap-2 shrink-0">
                  <ArrowUpDown className="w-4 h-4 text-slate-500 shrink-0" />
                  <label htmlFor="sort-select" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                    Sort by:
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/25 cursor-pointer"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Filter Dropdowns Row */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-400 mr-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filters
                </span>

                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by minimum amount"
                  value={amountFilter}
                  onChange={(e) => setAmountFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                >
                  {AMOUNT_FILTERS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by likelihood"
                  value={likelihoodFilter}
                  onChange={(e) => setLikelihoodFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                >
                  {LIKELIHOOD_FILTERS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by application type"
                  value={appTypeFilter}
                  onChange={(e) => setAppTypeFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                >
                  {APP_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by tracking status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                >
                  {STATUS_FILTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer ml-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Filters
                  </button>
                )}
              </div>
            </section>

            {/* Results Count */}
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span>
                Showing <strong className="text-slate-800">{filteredEligible.length}</strong> verified eligible{' '}
                {filteredEligible.length === 1 ? 'scholarship' : 'scholarships'}
              </span>
              <span>
                Last synced:{' '}
                {data?.updateLog?.lastUpdatedAt
                  ? new Date(data.updateLog.lastUpdatedAt).toLocaleString()
                  : 'Just now'}
              </span>
            </div>

            {/* Scholarship List */}
            {filteredEligible.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <p className="text-sm font-semibold text-slate-700">No scholarships match your current filters.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-rose-700 cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredEligible.map((s) => (
                  <ScholarshipCard
                    key={s.id}
                    scholarship={s}
                    onUpdateTracking={handleUpdateTracking}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: BLOCKED AUDIT */}
        {activeTab === 'blocked' && <BlockedAuditView blocked={data?.blocked || []} />}

        {/* TAB 3: LIVE SOURCES */}
        {activeTab === 'sources' && (
          <SourcesView
            updateLog={data?.updateLog}
            updating={updating}
            onTriggerUpdate={handleRunUpdate}
          />
        )}
      </main>

      {/* Profile Drawer & Add Modal */}
      <ProfileDrawer
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
        onSave={handleSaveProfile}
        onReset={handleResetProfile}
      />

      <AddScholarshipModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={handleAddCustom}
      />
    </div>
  );
}
