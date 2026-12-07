import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  Users,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { apiFetch } from './lib/api.ts';
import type {
  BeneficiarySummary,
  PaginatedResponse,
  Program,
  ReportingSummary,
  TransitionQueueResponse,
  TransitionRecommendation,
} from './types.ts';
import { SignInView } from './components/SignInView.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { BeneficiariesView } from './components/BeneficiariesView.tsx';
import { TransitionsView } from './components/TransitionsView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { ProgramsView } from './components/ProgramsView.tsx';
import { RegisterBeneficiaryModal } from './components/RegisterBeneficiaryModal.tsx';
import { BeneficiaryDossierModal } from './components/BeneficiaryDossierModal.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';

type NavTab =
  | 'overview'
  | 'beneficiaries'
  | 'transitions'
  | 'reports'
  | 'programs';

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Lifecycle Overview',
  beneficiaries: 'Beneficiary Registry',
  transitions: 'Transition Queue',
  reports: 'Custom Reports',
  programs: 'Programs & Transition Rules',
};

const PAGE_SIZE = 50;

function Workspace() {
  const { user, loading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('overview');

  const [programs, setPrograms] = useState<Program[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<BeneficiarySummary[]>([]);
  const [beneficiaryTotal, setBeneficiaryTotal] = useState(0);
  const [beneficiaryPage, setBeneficiaryPage] = useState(1);
  const [beneficiaryTotalPages, setBeneficiaryTotalPages] = useState(1);

  const [transitions, setTransitions] = useState<TransitionRecommendation[]>(
    []
  );
  const [transitionTotal, setTransitionTotal] = useState(0);
  const [transitionPage, setTransitionPage] = useState(1);
  const [transitionTotalPages, setTransitionTotalPages] = useState(1);
  const [transitionStatusFilter, setTransitionStatusFilter] =
    useState('Pending Review');
  const [pendingCount, setPendingCount] = useState(0);

  const [report, setReport] = useState<ReportingSummary | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');

  const [showRegister, setShowRegister] = useState(false);
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<
    number | null
  >(null);

  const [avatarErr, setAvatarErr] = useState(false);

  // Debounce live search input so typing doesn't spam queries
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setBeneficiaryPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchAllData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const benParams = new URLSearchParams();
      if (debouncedSearch.trim()) benParams.set('search', debouncedSearch.trim());
      if (stageFilter !== 'All') benParams.set('stage', stageFilter);
      if (statusFilter !== 'All') benParams.set('status', statusFilter);
      if (districtFilter !== 'All') benParams.set('district', districtFilter);
      benParams.set('page', String(beneficiaryPage));
      benParams.set('pageSize', String(PAGE_SIZE));

      const transParams = new URLSearchParams();
      if (transitionStatusFilter !== 'All') {
        transParams.set('status', transitionStatusFilter);
      }
      transParams.set('page', String(transitionPage));
      transParams.set('pageSize', String(PAGE_SIZE));

      const [progData, benData, transData, repData] = await Promise.all([
        apiFetch<Program[]>('/api/programs'),
        apiFetch<PaginatedResponse<BeneficiarySummary>>(
          `/api/beneficiaries?${benParams.toString()}`
        ),
        apiFetch<TransitionQueueResponse>(
          `/api/transitions?${transParams.toString()}`
        ),
        apiFetch<ReportingSummary>('/api/reports/summary'),
      ]);

      setPrograms(progData);
      setBeneficiaries(benData.items);
      setBeneficiaryTotal(benData.total);
      setBeneficiaryTotalPages(benData.totalPages);

      setTransitions(transData.items);
      setTransitionTotal(transData.total);
      setTransitionTotalPages(transData.totalPages);
      setPendingCount(transData.pendingCount);

      setReport(repData);
    } catch (err: unknown) {
      setDataError(
        err instanceof Error ? err.message : 'Failed to load platform data.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [
    user,
    debouncedSearch,
    stageFilter,
    statusFilter,
    districtFilter,
    beneficiaryPage,
    transitionStatusFilter,
    transitionPage,
  ]);

  useEffect(() => {
    if (user) {
      fetchAllData();
    }
  }, [user, fetchAllData]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm text-[#092E26] font-medium">
          Loading Nirmaan One...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <SignInView />
        <OfflineIndicator />
      </>
    );
  }

  const navItems: Array<{
    id: NavTab;
    label: string;
    shortLabel: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }> = [
    {
      id: 'overview',
      label: 'Home',
      shortLabel: 'Home',
      icon: LayoutDashboard,
    },
    {
      id: 'beneficiaries',
      label: 'Kids & Youth',
      shortLabel: 'Kids',
      icon: Users,
    },
    {
      id: 'transitions',
      label: 'Next Stage',
      shortLabel: 'Next',
      icon: ArrowLeftRight,
      count: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      id: 'reports',
      label: 'Reports',
      shortLabel: 'Reports',
      icon: BarChart3,
    },
    {
      id: 'programs',
      label: 'Programs',
      shortLabel: 'Programs',
      icon: Layers,
    },
  ];

  const coordinatorAvatar =
    !avatarErr && user.photoURL
      ? user.photoURL
      : '/src/assets/images/avatar_program_lead_1796641800294.jpg';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation Bar (Desktop & Mobile) */}
      <header className="bg-[#092E26] text-white border-b border-emerald-950/60 sticky top-0 z-40 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 lg:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="/icon.svg"
              alt="Nirmaan One"
              className="w-7 h-7 rounded-md shrink-0"
            />
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
              Nirmaan One
            </span>
          </button>

          <nav
            className="hidden lg:flex items-stretch h-full gap-1"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-t-2 ${
                    active
                      ? 'border-amber-300 text-amber-200 bg-emerald-900/50'
                      : 'border-transparent text-emerald-100/80 hover:text-white hover:bg-emerald-800/40'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span className="font-mono text-xs tabular-nums text-amber-300 font-semibold">
                      ({item.count})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton variant="sidebar" />
            </div>

            <button
              type="button"
              onClick={() => setShowRegister(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-[#092E26] bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Register Beneficiary</span>
              <span className="sm:hidden">Register</span>
            </button>

            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-emerald-800/70">
              <img
                src={coordinatorAvatar}
                alt={user.displayName || 'Program Coordinator'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarErr(true)}
                className="w-7 h-7 rounded-md object-cover border border-emerald-700/60 shrink-0"
              />
              <button
                type="button"
                onClick={signOut}
                title={`Sign out (${user.email})`}
                aria-label="Sign out"
                className="p-1.5 text-emerald-200 hover:text-white hover:bg-emerald-800/50 rounded-md transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Top Navigation Strip */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-emerald-800/70 bg-[#0B372D] grid grid-cols-5"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 min-h-[44px] text-[11px] font-medium transition-colors border-t-2 cursor-pointer ${
                  active
                    ? 'border-amber-300 text-amber-200 bg-emerald-900/50'
                    : 'border-transparent text-emerald-100/75 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full px-1">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 no-print">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[#4D6D5E]">Nirmaan One</span>
            <span className="text-[#B8CFC3]" aria-hidden="true">
              /
            </span>
            <h1 className="font-display text-lg font-bold text-[#092E26]">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex sm:hidden items-center gap-2">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#092E26] bg-white border border-[#D4E2DA] rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {dataError && (
          <div className="mb-6 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={fetchAllData}
              className="text-xs font-medium underline cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewView
            report={report}
            transitions={transitions}
            beneficiaries={beneficiaries}
            loading={loadingData}
            onSelectBeneficiary={(id) => setSelectedBeneficiaryId(id)}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'beneficiaries' && (
          <BeneficiariesView
            beneficiaries={beneficiaries}
            total={beneficiaryTotal}
            page={beneficiaryPage}
            pageSize={PAGE_SIZE}
            totalPages={beneficiaryTotalPages}
            programs={programs}
            districts={report?.districts || []}
            search={search}
            stageFilter={stageFilter}
            statusFilter={statusFilter}
            districtFilter={districtFilter}
            loading={loadingData}
            onSearchChange={setSearch}
            onStageFilterChange={(val) => {
              setStageFilter(val);
              setBeneficiaryPage(1);
            }}
            onStatusFilterChange={(val) => {
              setStatusFilter(val);
              setBeneficiaryPage(1);
            }}
            onDistrictFilterChange={(val) => {
              setDistrictFilter(val);
              setBeneficiaryPage(1);
            }}
            onPageChange={setBeneficiaryPage}
            onSelectBeneficiary={(id) => setSelectedBeneficiaryId(id)}
            onOpenRegister={() => setShowRegister(true)}
          />
        )}

        {activeTab === 'transitions' && (
          <TransitionsView
            transitions={transitions}
            total={transitionTotal}
            page={transitionPage}
            pageSize={PAGE_SIZE}
            totalPages={transitionTotalPages}
            statusFilter={transitionStatusFilter}
            loading={loadingData}
            onStatusFilterChange={(st) => {
              setTransitionStatusFilter(st);
              setTransitionPage(1);
            }}
            onPageChange={setTransitionPage}
            onRefresh={fetchAllData}
            onSelectBeneficiary={(id) => setSelectedBeneficiaryId(id)}
          />
        )}

        {activeTab === 'reports' && <ReportsView programs={programs} />}

        {activeTab === 'programs' && <ProgramsView programs={programs} />}
      </main>

      {showRegister && (
        <RegisterBeneficiaryModal
          programs={programs}
          onClose={() => setShowRegister(false)}
          onCreated={fetchAllData}
        />
      )}

      {selectedBeneficiaryId !== null && (
        <BeneficiaryDossierModal
          beneficiaryId={selectedBeneficiaryId}
          programs={programs}
          onClose={() => setSelectedBeneficiaryId(null)}
          onUpdated={fetchAllData}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Workspace />
    </AuthProvider>
  );
}
