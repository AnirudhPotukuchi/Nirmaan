import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  beneficiaries,
  enrollments,
  lifecycleEvents,
  programs,
  transitionRecommendations,
} from './schema.ts';

export interface CreateBeneficiaryInput {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  guardianName?: string;
  phone?: string;
  district: string;
  state: string;
  educationLevel: string;
  householdIncomeBand: string;
  initialProgramCode: string;
  cohort: string;
  centerName: string;
  enrolledDate: string;
  createdByUid?: string;
  recordedBy: string;
}

export interface CreateEnrollmentInput {
  beneficiaryId: number;
  programId: number;
  cohort: string;
  centerName: string;
  enrolledDate: string;
  exitDate?: string | null;
  enrollmentStatus: string;
  attendancePct?: number;
  assessmentScore?: number | null;
  outcomeSummary?: string;
  recordedBy: string;
}

function calculateAge(dob: string): number {
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 18;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export async function listPrograms() {
  try {
    return await db.select().from(programs).orderBy(programs.stageOrder);
  } catch (error) {
    console.error('Database query failed (listPrograms):', error);
    throw new Error('Failed to load programs.', { cause: error });
  }
}

export async function listBeneficiaries(filters: {
  search?: string;
  stage?: string;
  status?: string;
  district?: string;
}) {
  try {
    const conditions = [];

    if (filters.search && filters.search.trim()) {
      const q = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(beneficiaries.fullName, q),
          ilike(beneficiaries.nirmaanId, q),
          ilike(beneficiaries.district, q)
        )
      );
    }

    if (filters.stage && filters.stage !== 'All') {
      conditions.push(eq(beneficiaries.currentStage, filters.stage));
    }

    if (filters.status && filters.status !== 'All') {
      conditions.push(eq(beneficiaries.status, filters.status));
    }

    if (filters.district && filters.district !== 'All') {
      conditions.push(eq(beneficiaries.district, filters.district));
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(beneficiaries)
            .where(and(...conditions))
            .orderBy(desc(beneficiaries.updatedAt), beneficiaries.id)
        : await db
            .select()
            .from(beneficiaries)
            .orderBy(desc(beneficiaries.updatedAt), beneficiaries.id);

    const allEnrollments = await db
      .select({
        id: enrollments.id,
        beneficiaryId: enrollments.beneficiaryId,
        programId: enrollments.programId,
        programCode: programs.code,
        programName: programs.name,
        stageOrder: programs.stageOrder,
        cohort: enrollments.cohort,
        centerName: enrollments.centerName,
        enrolledDate: enrollments.enrolledDate,
        exitDate: enrollments.exitDate,
        enrollmentStatus: enrollments.enrollmentStatus,
        attendancePct: enrollments.attendancePct,
        assessmentScore: enrollments.assessmentScore,
        outcomeSummary: enrollments.outcomeSummary,
      })
      .from(enrollments)
      .innerJoin(programs, eq(enrollments.programId, programs.id))
      .orderBy(programs.stageOrder, enrollments.enrolledDate);

    const pendingTransitions = await db
      .select({
        id: transitionRecommendations.id,
        beneficiaryId: transitionRecommendations.beneficiaryId,
        toProgramName: programs.name,
        status: transitionRecommendations.status,
        priority: transitionRecommendations.priority,
      })
      .from(transitionRecommendations)
      .innerJoin(programs, eq(transitionRecommendations.toProgramId, programs.id))
      .where(eq(transitionRecommendations.status, 'Pending Review'));

    return rows.map((b) => ({
      ...b,
      age: calculateAge(b.dateOfBirth),
      enrollments: allEnrollments.filter((e) => e.beneficiaryId === b.id),
      pendingTransitionCount: pendingTransitions.filter(
        (t) => t.beneficiaryId === b.id
      ).length,
    }));
  } catch (error) {
    console.error('Database query failed (listBeneficiaries):', error);
    throw new Error('Failed to load beneficiary records.', { cause: error });
  }
}

export async function getBeneficiaryDetail(id: number) {
  try {
    const [person] = await db
      .select()
      .from(beneficiaries)
      .where(eq(beneficiaries.id, id));

    if (!person) return null;

    const personEnrollments = await db
      .select({
        id: enrollments.id,
        beneficiaryId: enrollments.beneficiaryId,
        programId: enrollments.programId,
        programCode: programs.code,
        programName: programs.name,
        stageOrder: programs.stageOrder,
        category: programs.category,
        cohort: enrollments.cohort,
        centerName: enrollments.centerName,
        enrolledDate: enrollments.enrolledDate,
        exitDate: enrollments.exitDate,
        enrollmentStatus: enrollments.enrollmentStatus,
        attendancePct: enrollments.attendancePct,
        assessmentScore: enrollments.assessmentScore,
        outcomeSummary: enrollments.outcomeSummary,
      })
      .from(enrollments)
      .innerJoin(programs, eq(enrollments.programId, programs.id))
      .where(eq(enrollments.beneficiaryId, id))
      .orderBy(programs.stageOrder, enrollments.enrolledDate);

    const personEvents = await db
      .select({
        id: lifecycleEvents.id,
        beneficiaryId: lifecycleEvents.beneficiaryId,
        programId: lifecycleEvents.programId,
        programName: programs.name,
        eventType: lifecycleEvents.eventType,
        title: lifecycleEvents.title,
        notes: lifecycleEvents.notes,
        eventDate: lifecycleEvents.eventDate,
        recordedBy: lifecycleEvents.recordedBy,
      })
      .from(lifecycleEvents)
      .leftJoin(programs, eq(lifecycleEvents.programId, programs.id))
      .where(eq(lifecycleEvents.beneficiaryId, id))
      .orderBy(desc(lifecycleEvents.eventDate), desc(lifecycleEvents.id));

    const allPrograms = await db.select().from(programs);
    const programMap = new Map(allPrograms.map((p) => [p.id, p]));

    const rawTransitions = await db
      .select()
      .from(transitionRecommendations)
      .where(eq(transitionRecommendations.beneficiaryId, id))
      .orderBy(desc(transitionRecommendations.createdAt));

    const personTransitions = rawTransitions.map((t) => ({
      ...t,
      fromProgramName: programMap.get(t.fromProgramId)?.name || 'Previous Program',
      toProgramName: programMap.get(t.toProgramId)?.name || 'Next Program',
      toProgramCode: programMap.get(t.toProgramId)?.code || '',
    }));

    return {
      ...person,
      age: calculateAge(person.dateOfBirth),
      enrollments: personEnrollments,
      events: personEvents,
      transitions: personTransitions,
    };
  } catch (error) {
    console.error('Database query failed (getBeneficiaryDetail):', error);
    throw new Error('Failed to load beneficiary profile.', { cause: error });
  }
}

export async function createBeneficiaryWithEnrollment(
  input: CreateBeneficiaryInput
) {
  try {
    const [program] = await db
      .select()
      .from(programs)
      .where(eq(programs.code, input.initialProgramCode));

    if (!program) {
      throw new Error('Selected program does not exist.');
    }

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(beneficiaries);

    const nextSeq = 101 + (count || 0) + Math.floor(Math.random() * 5);
    const nirmaanId = `NRN-${new Date().getFullYear()}-${String(nextSeq).padStart(4, '0')}`;

    const [created] = await db
      .insert(beneficiaries)
      .values({
        nirmaanId,
        fullName: input.fullName.trim(),
        dateOfBirth: input.dateOfBirth,
        gender: input.gender,
        guardianName: input.guardianName?.trim() || null,
        phone: input.phone?.trim() || null,
        district: input.district.trim(),
        state: input.state.trim(),
        educationLevel: input.educationLevel,
        householdIncomeBand: input.householdIncomeBand,
        currentStage: program.name,
        status: 'Active',
        createdByUid: input.createdByUid || null,
      })
      .returning();

    await db.insert(enrollments).values({
      beneficiaryId: created.id,
      programId: program.id,
      cohort: input.cohort.trim(),
      centerName: input.centerName.trim(),
      enrolledDate: input.enrolledDate,
      enrollmentStatus: 'Active',
      attendancePct: 95,
    });

    await db.insert(lifecycleEvents).values({
      beneficiaryId: created.id,
      programId: program.id,
      eventType: 'Enrollment',
      title: `Unified ID Created & Enrolled in ${program.name}`,
      notes: `Assigned ${nirmaanId} at ${input.centerName.trim()} (${input.cohort.trim()}).`,
      eventDate: input.enrolledDate,
      recordedBy: input.recordedBy,
    });

    return created;
  } catch (error) {
    console.error('Database write failed (createBeneficiaryWithEnrollment):', error);
    throw new Error('Failed to register beneficiary.', { cause: error });
  }
}

export async function addEnrollmentAndEvaluate(input: CreateEnrollmentInput) {
  try {
    const [person] = await db
      .select()
      .from(beneficiaries)
      .where(eq(beneficiaries.id, input.beneficiaryId));
    if (!person) {
      throw new Error('Beneficiary not found.');
    }

    const [program] = await db
      .select()
      .from(programs)
      .where(eq(programs.id, input.programId));
    if (!program) {
      throw new Error('Program not found.');
    }

    const [created] = await db
      .insert(enrollments)
      .values({
        beneficiaryId: input.beneficiaryId,
        programId: input.programId,
        cohort: input.cohort.trim(),
        centerName: input.centerName.trim(),
        enrolledDate: input.enrolledDate,
        exitDate: input.exitDate || null,
        enrollmentStatus: input.enrollmentStatus,
        attendancePct: input.attendancePct ?? 90,
        assessmentScore: input.assessmentScore ?? null,
        outcomeSummary: input.outcomeSummary?.trim() || null,
      })
      .returning();

    const nextStatus =
      input.enrollmentStatus === 'Placed'
        ? 'Placed'
        : input.enrollmentStatus === 'Exited - Ready for Next'
        ? 'Transition Ready'
        : 'Active';

    await db
      .update(beneficiaries)
      .set({
        currentStage: program.name,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(beneficiaries.id, input.beneficiaryId));

    await db.insert(lifecycleEvents).values({
      beneficiaryId: input.beneficiaryId,
      programId: program.id,
      eventType:
        input.enrollmentStatus === 'Placed'
          ? 'Placement'
          : input.enrollmentStatus === 'Completed' ||
            input.enrollmentStatus === 'Exited - Ready for Next'
          ? 'Completion'
          : 'Enrollment',
      title: `${program.name}: ${input.enrollmentStatus}`,
      notes:
        input.outcomeSummary?.trim() ||
        `Cohort ${input.cohort} at ${input.centerName}.`,
      eventDate: input.exitDate || input.enrolledDate,
      recordedBy: input.recordedBy,
    });

    if (
      input.enrollmentStatus === 'Completed' ||
      input.enrollmentStatus === 'Exited - Ready for Next'
    ) {
      await evaluateBeneficiaryEligibility(input.beneficiaryId);
    }

    return created;
  } catch (error) {
    console.error('Database write failed (addEnrollmentAndEvaluate):', error);
    throw new Error('Failed to record program enrollment.', { cause: error });
  }
}

export async function updateEnrollmentStatus(
  enrollmentId: number,
  updates: {
    enrollmentStatus: string;
    exitDate?: string | null;
    assessmentScore?: number | null;
    attendancePct?: number | null;
    outcomeSummary?: string | null;
    recordedBy: string;
  }
) {
  try {
    const [existing] = await db
      .select()
      .from(enrollments)
      .where(eq(enrollments.id, enrollmentId));

    if (!existing) {
      throw new Error('Enrollment record not found.');
    }

    const [program] = await db
      .select()
      .from(programs)
      .where(eq(programs.id, existing.programId));

    const [updated] = await db
      .update(enrollments)
      .set({
        enrollmentStatus: updates.enrollmentStatus,
        exitDate:
          updates.exitDate !== undefined ? updates.exitDate : existing.exitDate,
        assessmentScore:
          updates.assessmentScore !== undefined
            ? updates.assessmentScore
            : existing.assessmentScore,
        attendancePct:
          updates.attendancePct !== undefined
            ? updates.attendancePct
            : existing.attendancePct,
        outcomeSummary:
          updates.outcomeSummary !== undefined
            ? updates.outcomeSummary
            : existing.outcomeSummary,
      })
      .where(eq(enrollments.id, enrollmentId))
      .returning();

    const newBeneficiaryStatus =
      updates.enrollmentStatus === 'Placed'
        ? 'Placed'
        : updates.enrollmentStatus === 'Exited - Ready for Next'
        ? 'Transition Ready'
        : updates.enrollmentStatus === 'Completed'
        ? 'Transition Ready'
        : 'Active';

    await db
      .update(beneficiaries)
      .set({
        status: newBeneficiaryStatus,
        updatedAt: new Date(),
      })
      .where(eq(beneficiaries.id, existing.beneficiaryId));

    await db.insert(lifecycleEvents).values({
      beneficiaryId: existing.beneficiaryId,
      programId: existing.programId,
      eventType:
        updates.enrollmentStatus === 'Placed' ? 'Placement' : 'Completion',
      title: `${program?.name || 'Program'} marked as ${updates.enrollmentStatus}`,
      notes: updates.outcomeSummary || undefined,
      eventDate: updates.exitDate || new Date().toISOString().slice(0, 10),
      recordedBy: updates.recordedBy,
    });

    if (
      updates.enrollmentStatus === 'Completed' ||
      updates.enrollmentStatus === 'Exited - Ready for Next'
    ) {
      await evaluateBeneficiaryEligibility(existing.beneficiaryId);
    }

    return updated;
  } catch (error) {
    console.error('Database update failed (updateEnrollmentStatus):', error);
    throw new Error('Failed to update enrollment outcome.', { cause: error });
  }
}

export async function evaluateBeneficiaryEligibility(beneficiaryId: number) {
  try {
    const [person] = await db
      .select()
      .from(beneficiaries)
      .where(eq(beneficiaries.id, beneficiaryId));
    if (!person) return [];

    const allPrograms = await db.select().from(programs);
    const byCode = new Map(allPrograms.map((p) => [p.code, p]));
    const byId = new Map(allPrograms.map((p) => [p.id, p]));

    const personEnrollments = await db
      .select()
      .from(enrollments)
      .where(eq(enrollments.beneficiaryId, beneficiaryId));

    const existingProgramIds = new Set(
      personEnrollments.map((e) => e.programId)
    );
    const existingRecs = await db
      .select()
      .from(transitionRecommendations)
      .where(eq(transitionRecommendations.beneficiaryId, beneficiaryId));

    const age = calculateAge(person.dateOfBirth);
    const createdRecs = [];

    for (const enr of personEnrollments) {
      if (
        enr.enrollmentStatus !== 'Completed' &&
        enr.enrollmentStatus !== 'Exited - Ready for Next'
      ) {
        continue;
      }

      const fromProgram = byId.get(enr.programId);
      if (!fromProgram || !fromProgram.nextProgramCode) continue;

      let targetCode = fromProgram.nextProgramCode;
      if (
        fromProgram.code === 'SCH-ADOPT' &&
        (age < 17 || person.educationLevel.includes('Grade 10'))
      ) {
        targetCode = 'DIG-BRIDGE';
      }

      const toProgram = byCode.get(targetCode);
      if (!toProgram) continue;
      if (existingProgramIds.has(toProgram.id)) continue;

      const alreadyRecommended = existingRecs.some(
        (r) => r.toProgramId === toProgram.id && r.status !== 'Dismissed'
      );
      if (alreadyRecommended) continue;

      if (age < toProgram.minAge - 1) continue;

      const reason = `Exited ${fromProgram.name} (${person.educationLevel}, age ${age}, score ${
        enr.assessmentScore ?? 'N/A'
      }%) — eligible for ${toProgram.name}.`;

      const [rec] = await db
        .insert(transitionRecommendations)
        .values({
          beneficiaryId,
          fromProgramId: fromProgram.id,
          toProgramId: toProgram.id,
          eligibilityReason: reason,
          priority: (enr.assessmentScore ?? 0) >= 85 ? 'High' : 'Medium',
          status: 'Pending Review',
        })
        .returning();

      await db
        .update(beneficiaries)
        .set({ status: 'Transition Ready', updatedAt: new Date() })
        .where(eq(beneficiaries.id, beneficiaryId));

      await db.insert(lifecycleEvents).values({
        beneficiaryId,
        programId: toProgram.id,
        eventType: 'Transition Triggered',
        title: `Eligible for ${toProgram.name}`,
        notes: reason,
        eventDate: new Date().toISOString().slice(0, 10),
        recordedBy: 'Eligibility Engine',
      });

      createdRecs.push(rec);
    }

    return createdRecs;
  } catch (error) {
    console.error('Eligibility evaluation failed:', error);
    throw new Error('Failed to evaluate transition eligibility.', {
      cause: error,
    });
  }
}

export async function runOrganizationWideEligibilityScan() {
  try {
    const all = await db.select({ id: beneficiaries.id }).from(beneficiaries);
    let generated = 0;
    for (const row of all) {
      const created = await evaluateBeneficiaryEligibility(row.id);
      generated += created.length;
    }
    return { scanned: all.length, generated };
  } catch (error) {
    console.error('Organization eligibility scan failed:', error);
    throw new Error('Failed to scan organization-wide eligibility.', {
      cause: error,
    });
  }
}

export async function listTransitions(statusFilter?: string) {
  try {
    const allPrograms = await db.select().from(programs);
    const programMap = new Map(allPrograms.map((p) => [p.id, p]));

    const rows = await db
      .select({
        id: transitionRecommendations.id,
        beneficiaryId: transitionRecommendations.beneficiaryId,
        nirmaanId: beneficiaries.nirmaanId,
        fullName: beneficiaries.fullName,
        district: beneficiaries.district,
        state: beneficiaries.state,
        educationLevel: beneficiaries.educationLevel,
        dateOfBirth: beneficiaries.dateOfBirth,
        fromProgramId: transitionRecommendations.fromProgramId,
        toProgramId: transitionRecommendations.toProgramId,
        eligibilityReason: transitionRecommendations.eligibilityReason,
        priority: transitionRecommendations.priority,
        status: transitionRecommendations.status,
        notes: transitionRecommendations.notes,
        createdAt: transitionRecommendations.createdAt,
      })
      .from(transitionRecommendations)
      .innerJoin(
        beneficiaries,
        eq(transitionRecommendations.beneficiaryId, beneficiaries.id)
      )
      .orderBy(desc(transitionRecommendations.createdAt));

    const filtered =
      statusFilter && statusFilter !== 'All'
        ? rows.filter((r) => r.status === statusFilter)
        : rows;

    return filtered.map((r) => ({
      ...r,
      age: calculateAge(r.dateOfBirth),
      fromProgramName: programMap.get(r.fromProgramId)?.name || 'Unknown',
      toProgramName: programMap.get(r.toProgramId)?.name || 'Unknown',
      toProgramCode: programMap.get(r.toProgramId)?.code || '',
    }));
  } catch (error) {
    console.error('Database query failed (listTransitions):', error);
    throw new Error('Failed to load transition queue.', { cause: error });
  }
}

export async function processTransitionAction(
  transitionId: number,
  action: 'refer' | 'enroll' | 'dismiss',
  payload: {
    cohort?: string;
    centerName?: string;
    notes?: string;
    reviewerUid?: string;
    reviewerName: string;
  }
) {
  try {
    const [rec] = await db
      .select()
      .from(transitionRecommendations)
      .where(eq(transitionRecommendations.id, transitionId));

    if (!rec) {
      throw new Error('Transition recommendation not found.');
    }

    const [toProgram] = await db
      .select()
      .from(programs)
      .where(eq(programs.id, rec.toProgramId));

    const [person] = await db
      .select()
      .from(beneficiaries)
      .where(eq(beneficiaries.id, rec.beneficiaryId));

    if (!toProgram || !person) {
      throw new Error('Related program or beneficiary missing.');
    }

    const today = new Date().toISOString().slice(0, 10);

    if (action === 'dismiss') {
      const [updated] = await db
        .update(transitionRecommendations)
        .set({
          status: 'Dismissed',
          notes: payload.notes || rec.notes,
          reviewedByUid: payload.reviewerUid || null,
          updatedAt: new Date(),
        })
        .where(eq(transitionRecommendations.id, transitionId))
        .returning();
      return updated;
    }

    if (action === 'refer') {
      const [updated] = await db
        .update(transitionRecommendations)
        .set({
          status: 'Referred',
          notes: payload.notes || rec.notes,
          reviewedByUid: payload.reviewerUid || null,
          updatedAt: new Date(),
        })
        .where(eq(transitionRecommendations.id, transitionId))
        .returning();

      await db.insert(lifecycleEvents).values({
        beneficiaryId: rec.beneficiaryId,
        programId: toProgram.id,
        eventType: 'Counseling',
        title: `Referred to ${toProgram.name}`,
        notes: payload.notes || 'Coordinator initiated transition outreach.',
        eventDate: today,
        recordedBy: payload.reviewerName,
      });

      return updated;
    }

    // action === 'enroll'
    const cohort = payload.cohort?.trim() || `${new Date().getFullYear()} Q4 Cohort`;
    const centerName =
      payload.centerName?.trim() || `Nirmaan ${person.district} Center`;

    await db.insert(enrollments).values({
      beneficiaryId: rec.beneficiaryId,
      programId: toProgram.id,
      cohort,
      centerName,
      enrolledDate: today,
      enrollmentStatus: 'Active',
      attendancePct: 95,
    });

    await db
      .update(beneficiaries)
      .set({
        currentStage: toProgram.name,
        status: 'Active',
        updatedAt: new Date(),
      })
      .where(eq(beneficiaries.id, rec.beneficiaryId));

    const [updated] = await db
      .update(transitionRecommendations)
      .set({
        status: 'Enrolled',
        notes:
          payload.notes ||
          `Enrolled in ${toProgram.name} (${cohort} at ${centerName}).`,
        reviewedByUid: payload.reviewerUid || null,
        updatedAt: new Date(),
      })
      .where(eq(transitionRecommendations.id, transitionId))
      .returning();

    await db.insert(lifecycleEvents).values({
      beneficiaryId: rec.beneficiaryId,
      programId: toProgram.id,
      eventType: 'Enrollment',
      title: `Transitioned to ${toProgram.name}`,
      notes: `Approved and enrolled in ${cohort} at ${centerName}.`,
      eventDate: today,
      recordedBy: payload.reviewerName,
    });

    return updated;
  } catch (error) {
    console.error('Database write failed (processTransitionAction):', error);
    throw new Error('Failed to process transition action.', { cause: error });
  }
}

export async function logBeneficiaryEvent(input: {
  beneficiaryId: number;
  programId?: number | null;
  eventType: string;
  title: string;
  notes?: string;
  eventDate: string;
  recordedBy: string;
}) {
  try {
    const [created] = await db
      .insert(lifecycleEvents)
      .values({
        beneficiaryId: input.beneficiaryId,
        programId: input.programId || null,
        eventType: input.eventType,
        title: input.title.trim(),
        notes: input.notes?.trim() || null,
        eventDate: input.eventDate,
        recordedBy: input.recordedBy,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database write failed (logBeneficiaryEvent):', error);
    throw new Error('Failed to log lifecycle event.', { cause: error });
  }
}

export async function getReportingSummary(filters: {
  district?: string;
  stage?: string;
}) {
  try {
    const allBeneficiaries = await db.select().from(beneficiaries);
    const allPrograms = await db
      .select()
      .from(programs)
      .orderBy(programs.stageOrder);
    const allEnrollments = await db.select().from(enrollments);
    const allTransitions = await db.select().from(transitionRecommendations);

    const filteredBeneficiaries = allBeneficiaries.filter((b) => {
      if (filters.district && filters.district !== 'All' && b.district !== filters.district)
        return false;
      if (filters.stage && filters.stage !== 'All' && b.currentStage !== filters.stage)
        return false;
      return true;
    });

    const beneficiaryIds = new Set(filteredBeneficiaries.map((b) => b.id));
    const filteredEnrollments = allEnrollments.filter((e) =>
      beneficiaryIds.has(e.beneficiaryId)
    );

    const enrollmentCountsByBeneficiary = new Map<number, number>();
    for (const e of filteredEnrollments) {
      enrollmentCountsByBeneficiary.set(
        e.beneficiaryId,
        (enrollmentCountsByBeneficiary.get(e.beneficiaryId) || 0) + 1
      );
    }

    const multiProgramCount = Array.from(
      enrollmentCountsByBeneficiary.values()
    ).filter((c) => c >= 2).length;

    const programBreakdown = allPrograms.map((p) => {
      const pEnrollments = filteredEnrollments.filter((e) => e.programId === p.id);
      const active = pEnrollments.filter(
        (e) => e.enrollmentStatus === 'Active'
      ).length;
      const completed = pEnrollments.filter(
        (e) =>
          e.enrollmentStatus === 'Completed' ||
          e.enrollmentStatus === 'Exited - Ready for Next' ||
          e.enrollmentStatus === 'Placed'
      ).length;
      const placed = pEnrollments.filter(
        (e) => e.enrollmentStatus === 'Placed'
      ).length;
      const avgScoreRows = pEnrollments.filter((e) => e.assessmentScore !== null);
      const avgScore =
        avgScoreRows.length > 0
          ? Math.round(
              avgScoreRows.reduce((s, r) => s + (r.assessmentScore || 0), 0) /
                avgScoreRows.length
            )
          : 0;

      return {
        programId: p.id,
        code: p.code,
        name: p.name,
        category: p.category,
        stageOrder: p.stageOrder,
        totalEnrollments: pEnrollments.length,
        active,
        completed,
        placed,
        avgScore,
      };
    });

    const districtMap = new Map<
      string,
      {
        district: string;
        state: string;
        total: number;
        active: number;
        transitionReady: number;
        placed: number;
        needsFollowUp: number;
      }
    >();

    for (const b of filteredBeneficiaries) {
      const entry = districtMap.get(b.district) || {
        district: b.district,
        state: b.state,
        total: 0,
        active: 0,
        transitionReady: 0,
        placed: 0,
        needsFollowUp: 0,
      };
      entry.total += 1;
      if (b.status === 'Active') entry.active += 1;
      if (b.status === 'Transition Ready') entry.transitionReady += 1;
      if (b.status === 'Placed') entry.placed += 1;
      if (b.status === 'Needs Follow-up') entry.needsFollowUp += 1;
      districtMap.set(b.district, entry);
    }

    const pendingTransitions = allTransitions.filter(
      (t) =>
        beneficiaryIds.has(t.beneficiaryId) && t.status === 'Pending Review'
    ).length;

    const enrolledTransitions = allTransitions.filter(
      (t) => beneficiaryIds.has(t.beneficiaryId) && t.status === 'Enrolled'
    ).length;

    return {
      kpis: {
        totalBeneficiaries: filteredBeneficiaries.length,
        multiProgramBeneficiaries: multiProgramCount,
        transitionReady: filteredBeneficiaries.filter(
          (b) => b.status === 'Transition Ready'
        ).length,
        placedBeneficiaries: filteredBeneficiaries.filter(
          (b) => b.status === 'Placed'
        ).length,
        pendingReviews: pendingTransitions,
        completedTransitions: enrolledTransitions,
      },
      programBreakdown,
      districtBreakdown: Array.from(districtMap.values()).sort(
        (a, b) => b.total - a.total
      ),
      districts: Array.from(new Set(allBeneficiaries.map((b) => b.district))).sort(),
    };
  } catch (error) {
    console.error('Database query failed (getReportingSummary):', error);
    throw new Error('Failed to generate impact report.', { cause: error });
  }
}
