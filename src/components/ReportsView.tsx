import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiDownloadCsv, apiFetch } from '../lib/api.ts';
import type { Program, ReportingSummary } from '../types.ts';

interface ReportsViewProps {
  programs: Program[];
}

export function ReportsView({ programs }: ReportsViewProps) {
  const [districtFilter, setDistrictFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [report, setReport] = useState<ReportingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (districtFilter !== 'All') params.set('district', districtFilter);
        if (stageFilter !== 'All') params.set('stage', stageFilter);
        const data = await apiFetch<ReportingSummary>(
          `/api/reports/summary?${params.toString()}`
        );
        if (active) setReport(data);
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load report.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [districtFilter, stageFilter]);

  const handleExportCsv = async () => {
    setExporting(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (districtFilter !== 'All') params.set('district', districtFilter);
      if (stageFilter !== 'All') params.set('stage', stageFilter);
      await apiDownloadCsv(
        `/api/reports/export.csv?${params.toString()}`,
        `nirmaan-lifecycle-report-${new Date().toISOString().slice(0, 10)}.csv`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 border border-[#D0DCEB] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs no-print">
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="w-full sm:w-auto">
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Filter by District
            </label>
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 sm:py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              <option value="All">All Districts</option>
              {(report?.districts || []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-auto">
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Filter by Current Stage
            </label>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 sm:py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              <option value="All">All Stages</option>
              {programs.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0 w-full md:w-auto">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#184078] hover:bg-[#12315C] disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{exporting ? 'Exporting CSV...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading || !report ? (
        <div className="space-y-4">
          <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-white to-[#E6EFFA] border border-[#C6D6EC] rounded-xl p-4 shadow-xs">
              <p className="text-xs text-[#2F496B]">Beneficiaries in Scope</p>
              <p className="font-display text-2xl font-bold text-[#184078] mt-1 tabular-nums">
                {report.kpis.totalBeneficiaries}
              </p>
            </div>
            <div className="bg-gradient-to-br from-white to-[#E0F4FC] border border-[#BAE3F5] rounded-xl p-4 shadow-xs">
              <p className="text-xs text-[#0B6687]">Cross-Program Retention</p>
              <p className="font-display text-2xl font-bold text-[#0B8AB3] mt-1 tabular-nums">
                {report.kpis.multiProgramBeneficiaries}
              </p>
            </div>
            <div className="bg-gradient-to-br from-white to-[#E3F5E3] border border-[#BFE2BF] rounded-xl p-4 shadow-xs">
              <p className="text-xs text-[#2D6E2D]">Transitions Enrolled</p>
              <p className="font-display text-2xl font-bold text-[#3B873B] mt-1 tabular-nums">
                {report.kpis.completedTransitions}
              </p>
            </div>
            <div className="bg-gradient-to-br from-white to-[#FEF3D1] border border-[#F5DAA0] rounded-xl p-4 shadow-xs">
              <p className="text-xs text-[#8C6100]">Pending Reviews</p>
              <p className="font-display text-2xl font-bold text-[#B37A00] mt-1 tabular-nums">
                {report.kpis.pendingReviews}
              </p>
            </div>
          </div>

          {/* Program Performance Matrix */}
          <div className="bg-white/95 border border-[#D0DCEB] rounded-xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Program Intervention Breakdown
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live PostgreSQL aggregation across Nirmaan program enrollments
              </p>
            </div>
            <div className="md:hidden divide-y divide-[#E2EAF4]">
              {report.programBreakdown.map((row) => (
                <div key={row.programId} className="p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      0{row.stageOrder}. {row.name}
                    </span>
                    <span className="text-slate-500">{row.category}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-[11px] bg-[#F4F8FC] rounded-lg p-2.5">
                    <div>
                      <p className="text-slate-500 font-sans">Total</p>
                      <p className="font-semibold text-slate-900">{row.totalEnrollments}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 font-sans">Active / Done</p>
                      <p className="font-semibold text-slate-800">{row.active} / {row.completed}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 font-sans">Placed / Avg</p>
                      <p className="font-semibold text-[#3B873B]">
                        {row.placed} ({row.avgScore > 0 ? `${row.avgScore}%` : '—'})
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-4">Program</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Total Enrollments</th>
                    <th className="py-3 px-4 text-right">Active</th>
                    <th className="py-3 px-4 text-right">Completed / Exited</th>
                    <th className="py-3 px-4 text-right">Placed</th>
                    <th className="py-3 px-4 text-right">Avg Assessment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {report.programBreakdown.map((row) => (
                    <tr key={row.programId} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        0{row.stageOrder}. {row.name}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {row.category}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {row.totalEnrollments}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {row.active}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {row.completed}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#3B873B] font-medium">
                        {row.placed}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {row.avgScore > 0 ? `${row.avgScore}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* District Impact Matrix */}
          <div className="bg-white/95 border border-[#D0DCEB] rounded-xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-[#D0DCEB] bg-[#F4F8FC]">
              <h2 className="font-display text-base font-semibold text-[#184078]">
                District-Wise Reach &amp; Outcomes
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Regional distribution of beneficiaries and transition readiness
              </p>
            </div>
            <div className="md:hidden divide-y divide-[#E2EAF4]">
              {report.districtBreakdown.map((d) => (
                <div key={d.district} className="p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {d.district}, {d.state}
                    </span>
                    <span className="font-mono font-semibold text-[#184078] tabular-nums">
                      {d.total} total
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 font-mono tabular-nums text-[11px] bg-[#F4F8FC] rounded-lg p-2.5">
                    <div>
                      <p className="text-slate-500 font-sans">Active</p>
                      <p className="font-semibold text-slate-800">{d.active}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 font-sans">Ready</p>
                      <p className="font-semibold text-[#B37A00]">{d.transitionReady}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 font-sans">Placed</p>
                      <p className="font-semibold text-[#3B873B]">{d.placed}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 font-sans">Follow-up</p>
                      <p className="font-semibold text-[#C81E25]">{d.needsFollowUp}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D0DCEB] text-xs font-medium text-[#2F496B] bg-[#EDF3FA]">
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-4">State</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Active</th>
                    <th className="py-3 px-4 text-right">Transition Ready</th>
                    <th className="py-3 px-4 text-right">Placed</th>
                    <th className="py-3 px-4 text-right">Needs Follow-up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {report.districtBreakdown.map((d) => (
                    <tr key={d.district} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {d.district}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{d.state}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {d.total}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {d.active}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#B37A00] font-medium">
                        {d.transitionReady}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#3B873B] font-medium">
                        {d.placed}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#C81E25]">
                        {d.needsFollowUp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
