import { ArrowRight } from 'lucide-react';
import type {
  BeneficiarySummary,
  ReportingSummary,
  TransitionRecommendation,
} from '../types.ts';
import { StatusText } from './StatusText.tsx';

interface OverviewViewProps {
  report: ReportingSummary | null;
  transitions: TransitionRecommendation[];
  beneficiaries: BeneficiarySummary[];
  loading: boolean;
  onSelectBeneficiary: (id: number) => void;
  onNavigate: (tab: 'beneficiaries' | 'transitions' | 'reports' | 'programs') => void;
}

const STAGE_BAR_COLORS = [
  'bg-emerald-700',
  'bg-teal-600',
  'bg-amber-600',
  'bg-sky-700',
];

export function OverviewView({
  report,
  transitions,
  beneficiaries,
  loading,
  onSelectBeneficiary,
  onNavigate,
}: OverviewViewProps) {
  if (loading || !report) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 bg-white/80 border border-[#D4E2DA] rounded-xl animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 bg-white/80 border border-[#D4E2DA] rounded-xl animate-pulse" />
      </div>
    );
  }

  const pendingTransitions = transitions.filter(
    (t) => t.status === 'Pending Review' || t.status === 'Referred'
  );
  const maxEnrollments = Math.max(
    1,
    ...report.programBreakdown.map((p) => p.totalEnrollments)
  );
  const multiPct =
    report.kpis.totalBeneficiaries > 0
      ? Math.round(
          (report.kpis.multiProgramBeneficiaries /
            report.kpis.totalBeneficiaries) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* 4-Column Tinted KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-white via-[#F6FBF8] to-[#E6F4EC] border border-[#C8E2D4] rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium text-[#355246]">
            Unified Beneficiaries
          </p>
          <p className="font-display text-2xl font-bold text-[#092E26] mt-1.5 tabular-nums">
            {report.kpis.totalBeneficiaries}
          </p>
          <p className="text-xs text-[#4A6B5D] mt-1">
            Active across {report.districts.length} districts
          </p>
        </div>

        <div className="bg-gradient-to-br from-white via-[#F3FAFB] to-[#E3F2F5] border border-[#C5DFE6] rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium text-[#2F535C]">
            Multi-Program Journeys
          </p>
          <p className="font-display text-2xl font-bold text-[#0F4C5C] mt-1.5 tabular-nums">
            {report.kpis.multiProgramBeneficiaries}
            <span className="text-sm font-normal text-[#4D6E77] ml-1.5">
              ({multiPct}%)
            </span>
          </p>
          <p className="text-xs text-[#4D6E77] mt-1">
            Enrolled in 2 or more Nirmaan stages
          </p>
        </div>

        <div className="bg-gradient-to-br from-white via-[#FFFDF7] to-[#FEF2D6] border border-[#F0DCB0] rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium text-[#7C5313]">
            Transition Ready Queue
          </p>
          <p className="font-display text-2xl font-bold text-amber-800 mt-1.5 tabular-nums">
            {report.kpis.pendingReviews}
          </p>
          <p className="text-xs text-[#8C6424] mt-1">
            Eligible for next intervention stage
          </p>
        </div>

        <div className="bg-gradient-to-br from-white via-[#F3FCF6] to-[#DCFCE7] border border-[#BBE7CB] rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium text-[#1D5E3A]">
            Placed in Formal Careers
          </p>
          <p className="font-display text-2xl font-bold text-emerald-800 mt-1.5 tabular-nums">
            {report.kpis.placedBeneficiaries}
          </p>
          <p className="text-xs text-[#2E6E4A] mt-1">
            Verified Impact Hiring outcomes
          </p>
        </div>
      </div>

      {/* Main Split: Program Lifecycle Funnel + Priority Transitions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white/95 border border-[#D4E2DA] rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#092E26]">
                Lifecycle Stage Funnel
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enrollments and completions across Nirmaan interventions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('programs')}
              className="text-xs font-medium text-emerald-800 hover:text-emerald-950 cursor-pointer whitespace-nowrap"
            >
              View programs
            </button>
          </div>

          <div className="space-y-4">
            {report.programBreakdown.map((prog, index) => {
              const widthPct = Math.max(
                10,
                Math.round((prog.totalEnrollments / maxEnrollments) * 100)
              );
              const barColor =
                STAGE_BAR_COLORS[index % STAGE_BAR_COLORS.length];
              return (
                <div key={prog.programId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-900">
                      0{prog.stageOrder}. {prog.name}
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {prog.totalEnrollments} total · {prog.active} active ·{' '}
                      {prog.completed} completed
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#EAF2EE] rounded-md overflow-hidden">
                    <div
                      className={`h-full ${barColor} rounded-md transition-all`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white/95 border border-[#D4E2DA] rounded-xl overflow-hidden flex flex-col shadow-xs">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#D4E2DA] bg-[#F5FAF7]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#092E26]">
                Actionable Next-Stage Transitions
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Beneficiaries who exited a program and qualify for the next tier
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transitions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-950 cursor-pointer whitespace-nowrap"
            >
              <span>Open queue</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {pendingTransitions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600">
                All transition recommendations have been reviewed.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D4E2DA] text-xs font-medium text-[#355246] bg-[#F1F7F4]">
                    <th className="py-2.5 px-4">Beneficiary</th>
                    <th className="py-2.5 px-4">Eligible Pathway</th>
                    <th className="py-2.5 px-4">State</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4EFE9] text-sm">
                  {pendingTransitions.slice(0, 5).map((tr) => (
                    <tr
                      key={tr.id}
                      className="hover:bg-[#F4FAF6] transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <p className="font-medium text-slate-900 text-xs">
                          {tr.fullName}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          {tr.nirmaanId} · {tr.district}
                        </p>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-700">
                        <span className="text-slate-500">
                          {tr.fromProgramName}
                        </span>
                        <span className="mx-1.5 text-slate-400">→</span>
                        <span className="font-medium text-emerald-800">
                          {tr.toProgramName}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusText status={tr.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectBeneficiary(tr.beneficiaryId)}
                          className="text-xs font-medium text-emerald-800 hover:text-emerald-950 cursor-pointer whitespace-nowrap"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent Multi-Program Beneficiaries Snapshot */}
      <div className="bg-white/95 border border-[#D4E2DA] rounded-xl overflow-hidden shadow-xs">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D4E2DA] bg-[#F5FAF7]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#092E26]">
              Recent Beneficiary Journeys
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unified cross-program records sorted by most recent lifecycle update
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('beneficiaries')}
            className="text-xs font-medium text-emerald-800 hover:text-emerald-950 cursor-pointer whitespace-nowrap"
          >
            All beneficiaries
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D4E2DA] text-xs font-medium text-[#355246] bg-[#F1F7F4]">
                <th className="py-2.5 px-4">Nirmaan ID</th>
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-4">Location</th>
                <th className="py-2.5 px-4">Program History</th>
                <th className="py-2.5 px-4">Current Stage</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4EFE9] text-xs">
              {beneficiaries.slice(0, 6).map((b) => (
                <tr
                  key={b.id}
                  onClick={() => onSelectBeneficiary(b.id)}
                  className="hover:bg-[#F4FAF6] transition-colors cursor-pointer"
                >
                  <td className="py-2.5 px-4 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                    {b.nirmaanId}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {b.fullName}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                    {b.district}, {b.state}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {b.enrollments.map((e) => e.programName).join(' → ')}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                    {b.currentStage}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <StatusText status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
