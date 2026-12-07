export interface Program {
  id: number;
  code: string;
  name: string;
  stageOrder: number;
  category: string;
  minAge: number;
  maxAge: number;
  description: string;
  nextProgramCode: string | null;
  eligibilityCriteria: string;
}

export interface EnrollmentRecord {
  id: number;
  beneficiaryId: number;
  programId: number;
  programCode: string;
  programName: string;
  stageOrder: number;
  category?: string;
  cohort: string;
  centerName: string;
  enrolledDate: string;
  exitDate: string | null;
  enrollmentStatus: string;
  attendancePct: number | null;
  assessmentScore: number | null;
  outcomeSummary: string | null;
}

export interface LifecycleEvent {
  id: number;
  beneficiaryId: number;
  programId: number | null;
  programName: string | null;
  eventType: string;
  title: string;
  notes: string | null;
  eventDate: string;
  recordedBy: string;
}

export interface TransitionRecommendation {
  id: number;
  beneficiaryId: number;
  nirmaanId?: string;
  fullName?: string;
  district?: string;
  state?: string;
  educationLevel?: string;
  age?: number;
  fromProgramId: number;
  toProgramId: number;
  fromProgramName: string;
  toProgramName: string;
  toProgramCode: string;
  eligibilityReason: string;
  priority: string;
  status: string;
  notes: string | null;
  createdAt?: string;
}

export interface BeneficiarySummary {
  id: number;
  nirmaanId: string;
  fullName: string;
  dateOfBirth: string;
  age: number;
  gender: string;
  guardianName: string | null;
  phone: string | null;
  district: string;
  state: string;
  educationLevel: string;
  householdIncomeBand: string;
  currentStage: string;
  status: string;
  enrollments: EnrollmentRecord[];
  pendingTransitionCount: number;
}

export interface BeneficiaryDetail extends BeneficiarySummary {
  events: LifecycleEvent[];
  transitions: TransitionRecommendation[];
}

export interface ReportingSummary {
  kpis: {
    totalBeneficiaries: number;
    multiProgramBeneficiaries: number;
    transitionReady: number;
    placedBeneficiaries: number;
    pendingReviews: number;
    completedTransitions: number;
  };
  programBreakdown: Array<{
    programId: number;
    code: string;
    name: string;
    category: string;
    stageOrder: number;
    totalEnrollments: number;
    active: number;
    completed: number;
    placed: number;
    avgScore: number;
  }>;
  districtBreakdown: Array<{
    district: string;
    state: string;
    total: number;
    active: number;
    transitionReady: number;
    placed: number;
    needsFollowUp: number;
  }>;
  districts: string[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface TransitionQueueResponse
  extends PaginatedResponse<TransitionRecommendation> {
  pendingCount: number;
}

