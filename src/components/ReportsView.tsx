import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import type { BeneficiarySummary, Program, ReportingSummary } from '../types.ts';

interface ReportsViewProps {
  programs: Program[];
  beneficiaries: BeneficiarySummary[];
}

export function ReportsView({ programs, beneficiaries }: ReportsViewProps) {
  const [districtFilter, setDistrictFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [report, setReport] = useState<ReportingSummary | null>(null);
  const [loading, setLoading] = useState(true);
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

  const handleExportCsv = () => {
    const filteredRows = beneficiaries.filter((b) => {
      if (districtFilter !== 'All' && b.district !== districtFilter)
        return false;
      if (stageFilter !== 'All' && b.currentStage !== stageFilter) return false;
      return true;
    });

    const header = [
      'Nirmaan ID',
      'Full Name',
      'Age',
      'Gender',
      'District',
      'State',
      'Education Level',
      'Current Stage',
      'Status',
      'Program Journey',
    ];
    const lines = [
      header.join(','),
      ...filteredRows.map((b) =>
        [
          b.nirmaanId,
          `"${b.fullName.replace(/"/g, '""')}"`,
          b.age,
          b.gender,
          `"${b.district}"`,
          `"${b.state}"`,
          `"${b.educationLevel}"`,
          `"${b.currentStage}"`,
          `"${b.status}"`,
          `"${b.enrollments.map((e) => e.programName).join(' -> ')}"`,
        ].join(',')
      ),
    ];

    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nirmaan-lifecycle-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 border border-[#D4E2DA] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs no-print">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Filter by District
            </label>
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              <option value="All">All Districts</option>
              {(report?.districts || []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Filter by Current Stage
            </label>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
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

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#092E26] hover:bg-[#0D4035] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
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
            <div className="bg-gradient-to-br from-white to-[#EAF4EE] border border-[#C8E2D4] rounded-xl p-4 shadow-xs">
              <p className="text-xs text-[#355246]">Beneficiaries in Scope</p>
              <p className="font-display text-2xl font-bold text-[#092E26] mt-1 tabular-nums">
                {report.kpis.totalBeneficiaries}
              </p>
            </div>
            <div className="bg-gradient-to-br from-white to-[#E6F3F6] border border-[#C5DFE6] rounded-xl p-4 shadow-xs">
              <p className="text-xs text-[#2F535C]">Cross-Program Retention</p>
              <p className="font-display text-2xl font-bold text-[#0F4C5C] mt-1 tabular-nums">
                {report.kpis.multiProgramBeneficiaries}
              </p>
            </div>
            <div className="bg-gradient-to-br from-white to-[#DCFCE7] border border-[#BBE7CB] rounded-xl p-4 shadow-xs">
              <p className="text-xs text-[#1D5E3A]">Transitions Enrolled</p>
              <p className="font-display text-2xl font-bold text-emerald-800 mt-1 tabular-nums">
                {report.kpis.completedTransitions}
              </p>
            </div>
            <div className="bg-gradient-to-br from-white to-[#FEF3DC] border border-[#F0DCB0] rounded-xl p-4 shadow-xs">
              <p className="text-xs text-[#7C5313]">Pending Reviews</p>
              <p className="font-display text-2xl font-bold text-amber-800 mt-1 tabular-nums">
                {report.kpis.pendingReviews}
              </p>
            </div>
          </div>

          {/* Program Performance Matrix */}
          <div className="bg-white/95 border border-[#D4E2DA] rounded-xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Program Intervention Breakdown
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live PostgreSQL aggregation across Nirmaan program enrollments
              </p>
            </div>
            <div className="overflow-x-auto">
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
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-medium">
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
          <div className="bg-white/95 border border-[#D4E2DA] rounded-xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-[#D4E2DA] bg-[#F5FAF7]">
              <h2 className="font-display text-base font-semibold text-[#092E26]">
                District-Wise Reach &amp; Outcomes
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Regional distribution of beneficiaries and transition readiness
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D4E2DA] text-xs font-medium text-[#355246] bg-[#F1F7F4]">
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
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700 font-medium">
                        {d.transitionReady}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-medium">
                        {d.placed}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700">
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
