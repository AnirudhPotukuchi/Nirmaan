import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { BeneficiarySummary, Program } from '../types.ts';
import { StatusText } from './StatusText.tsx';

interface BeneficiariesViewProps {
  beneficiaries: BeneficiarySummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  programs: Program[];
  districts: string[];
  search: string;
  stageFilter: string;
  statusFilter: string;
  districtFilter: string;
  loading: boolean;
  onSearchChange: (val: string) => void;
  onStageFilterChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onDistrictFilterChange: (val: string) => void;
  onPageChange: (nextPage: number) => void;
  onSelectBeneficiary: (id: number) => void;
  onOpenRegister?: () => void;
  readOnly?: boolean;
  canRegister?: boolean;
}

export function BeneficiariesView({
  beneficiaries,
  total,
  page,
  pageSize,
  totalPages,
  programs,
  districts,
  search,
  stageFilter,
  statusFilter,
  districtFilter,
  loading,
  onSearchChange,
  onStageFilterChange,
  onStatusFilterChange,
  onDistrictFilterChange,
  onPageChange,
  onSelectBeneficiary,
  onOpenRegister,
  readOnly = false,
  canRegister = !readOnly,
}: BeneficiariesViewProps) {
  const stageOptions = ['All', ...programs.map((p) => p.name)];
  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(total, page * pageSize);

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="bg-white/95 border border-[#D4E2DA] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, Nirmaan ID (NRN-...), or district..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#C8DBD0] rounded-lg bg-[#FAFDFB] focus:outline-none focus:border-[#092E26]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-1 p-1 bg-[#EAF2EE] rounded-lg overflow-x-auto"
            role="tablist"
            aria-label="Filter by lifecycle stage"
          >
            {stageOptions.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onStageFilterChange(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stageFilter === st
                    ? 'bg-white text-[#092E26] shadow-xs'
                    : 'text-[#355246] hover:text-[#092E26]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-[#C8DBD0] rounded-lg bg-white text-[#092E26]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Transition Ready">Transition Ready</option>
            <option value="Placed">Placed</option>
            <option value="Needs Follow-up">Needs Follow-up</option>
          </select>

          <select
            aria-label="Filter by district"
            value={districtFilter}
            onChange={(e) => onDistrictFilterChange(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-[#C8DBD0] rounded-lg bg-white text-[#092E26]"
          >
            <option value="All">All Districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Registry Table */}
      <div className="bg-white/95 border border-[#D4E2DA] rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="divide-y divide-slate-200">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 px-4 flex items-center gap-4">
                <div className="h-3.5 w-28 bg-slate-200 rounded animate-pulse" />
                <div className="h-3.5 w-40 bg-slate-200 rounded animate-pulse" />
                <div className="h-3.5 flex-1 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : beneficiaries.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="font-display text-base font-semibold text-slate-900">
              No matching beneficiary records
            </h3>
            <p className="text-sm text-slate-500 mt-1 mb-5">
              {canRegister
                ? 'Adjust your search or filters, or register a new child or youth into Nirmaan One.'
                : 'Adjust your search or filters to view matching records.'}
            </p>
            {canRegister && onOpenRegister && (
              <button
                type="button"
                onClick={onOpenRegister}
                className="px-4 py-2 text-xs font-medium text-white bg-[#092E26] hover:bg-[#0D4035] rounded-lg cursor-pointer"
              >
                Register First Beneficiary
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D4E2DA] text-xs font-medium text-[#355246] bg-[#F1F7F4]">
                    <th className="py-3 px-4">Nirmaan ID</th>
                    <th className="py-3 px-4">Beneficiary</th>
                    <th className="py-3 px-4 text-right">Age</th>
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-4">Education</th>
                    <th className="py-3 px-4">Lifecycle Pathway</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Dossier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4EFE9] text-xs">
                  {beneficiaries.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => onSelectBeneficiary(b.id)}
                      className="hover:bg-[#F4FAF6] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {b.nirmaanId}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-medium text-slate-900">
                          {b.fullName}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {b.age}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                        {b.district}, {b.state}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                        {b.educationLevel}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">
                        {b.enrollments.length > 0
                          ? b.enrollments.map((e) => e.programName).join(' → ')
                          : b.currentStage}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <StatusText status={b.status} />
                          {b.registrationStatus === 'Pending Approval' && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-amber-100 text-amber-900 rounded">
                              Pending Approval
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBeneficiary(b.id);
                          }}
                          className="text-xs font-medium text-emerald-800 hover:text-emerald-950 cursor-pointer"
                        >
                          View Journey
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-[#D4E2DA] bg-[#F5FAF7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#355246]">
              <p className="tabular-nums">
                Showing <span className="font-semibold text-[#092E26]">{startIdx}–{endIdx}</span> of{' '}
                <span className="font-semibold text-[#092E26]">{total.toLocaleString()}</span> records
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => onPageChange(page - 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 font-medium border border-[#C8DBD0] bg-white hover:bg-[#EAF2EE] disabled:opacity-45 disabled:cursor-not-allowed rounded-md text-[#092E26] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <span className="font-mono tabular-nums px-2">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => onPageChange(page + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 font-medium border border-[#C8DBD0] bg-white hover:bg-[#EAF2EE] disabled:opacity-45 disabled:cursor-not-allowed rounded-md text-[#092E26] cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
