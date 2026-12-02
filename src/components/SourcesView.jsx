import React from 'react';
import { RefreshCw, CheckCircle2, AlertTriangle, ExternalLink, Clock, Globe } from 'lucide-react';

export default function SourcesView({ updateLog, updating, onTriggerUpdate }) {
  const results = updateLog?.sourceResults || [];

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-5 h-5 text-rose-600" />
            Live Canadian &amp; McGill Scholarship Updater
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {updateLog?.lastSummary || 'Click "Run Live Update" to verify official Canadian & McGill scholarship pages.'}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Last synced:{' '}
            <strong>
              {updateLog?.lastUpdatedAt
                ? new Date(updateLog.lastUpdatedAt).toLocaleString()
                : 'Not synced yet'}
            </strong>{' '}
            · Auto-refresh runs every {updateLog?.autoRefreshHours || 12} hours while server is running.
          </p>
        </div>

        <button
          type="button"
          onClick={onTriggerUpdate}
          disabled={updating}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-700 hover:bg-rose-800 text-white transition shadow-xs cursor-pointer disabled:opacity-60 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${updating ? 'animate-spin' : ''}`} />
          {updating ? 'Checking Live Sources...' : 'Run Live Update Now'}
        </button>
      </div>

      {results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            No live scan has been run in this session yet.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Click <strong>Run Live Update Now</strong> above to fetch live status and detect updated 2027 deadlines from
            8 official McGill, NSERC, Engineers Canada, IEEE, CIPS, and Universities Canada pages.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((src) => {
            const isLive = src.status === 'live';
            return (
              <div
                key={src.key}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {isLive ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                      <h3 className="text-sm font-bold text-slate-900 truncate">{src.name}</h3>
                    </div>
                    {src.pageTitle && (
                      <p className="text-xs text-slate-500 mt-1 truncate">Page: {src.pageTitle}</p>
                    )}
                    {src.detectedDeadline && (
                      <p className="text-xs font-medium text-emerald-700 mt-1">
                        Detected deadline on page: {src.detectedDeadline}
                      </p>
                    )}
                    {!isLive && (
                      <p className="text-xs text-amber-700 mt-1">
                        Using verified cached listing ({src.error || `HTTP ${src.httpStatus}`})
                      </p>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                      isLive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {isLive ? `Live (${src.durationMs}ms)` : 'Cached'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                  <span className="text-slate-400 truncate max-w-[260px]">{src.url}</span>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-rose-700 shrink-0"
                  >
                    Open
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
