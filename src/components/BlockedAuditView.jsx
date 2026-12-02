import React from 'react';
import { ShieldAlert, XCircle, ExternalLink, Info } from 'lucide-react';

export default function BlockedAuditView({ blocked }) {
  return (
    <div className="space-y-4">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-950">
          <p className="font-bold">Strict Eligibility Filter Active</p>
          <p className="text-amber-900/90 mt-0.5">
            These <strong>{blocked.length}</strong> scholarships were automatically blocked from your main feed
            because you do not meet one or more hard eligibility requirements. If your situation changes (for example,
            financial need or year of study), update <strong>My Profile</strong> and eligible awards will automatically
            move into your main feed.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {blocked.map((s) => (
          <div
            key={s.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 opacity-95"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 mb-2">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Blocked — Ineligible
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{s.provider}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg font-extrabold text-slate-400 line-through">
                    ${Number(s.amount).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="mt-3.5 space-y-1.5">
                {s.eligibility.blockingReasons.map((reason, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs text-rose-800 bg-rose-50/70 border border-rose-200/70 rounded-lg px-3 py-2"
                  >
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
              <span>{s.category}</span>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium"
              >
                Verify Source
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
