import express from 'express';
import path from 'path';
import * as dotenv from 'dotenv';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addEnrollmentAndEvaluate,
  createBeneficiaryWithEnrollment,
  exportBeneficiariesBatch,
  getBeneficiaryDetail,
  getReportingSummary,
  listBeneficiaries,
  listPrograms,
  listTransitions,
  logBeneficiaryEvent,
  processTransitionAction,
  runOrganizationWideEligibilityScan,
  updateEnrollmentStatus,
} from './src/db/lifecycle.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use((_req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json({
    uid: req.user?.uid,
    email: req.user?.email,
    name: req.user?.name || req.user?.email?.split('@')[0] || 'Coordinator',
  });
});

app.get('/api/programs', requireAuth, async (_req, res) => {
  try {
    const data = await listPrograms();
    res.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load programs.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/beneficiaries', requireAuth, async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const stage = typeof req.query.stage === 'string' ? req.query.stage : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const district = typeof req.query.district === 'string' ? req.query.district : undefined;
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
    const pageSize = typeof req.query.pageSize === 'string' ? Number(req.query.pageSize) : 50;

    const data = await listBeneficiaries({
      search,
      stage,
      status,
      district,
      page: Number.isFinite(page) ? page : 1,
      pageSize: Number.isFinite(pageSize) ? pageSize : 50,
    });
    res.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load beneficiaries.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/beneficiaries/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid beneficiary ID.' });
    }
    const detail = await getBeneficiaryDetail(id);
    if (!detail) {
      return res.status(404).json({ error: 'Beneficiary not found.' });
    }
    res.json(detail);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load beneficiary profile.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/beneficiaries', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body;
    if (
      !body?.fullName ||
      !body?.dateOfBirth ||
      !body?.gender ||
      !body?.district ||
      !body?.state ||
      !body?.educationLevel ||
      !body?.initialProgramCode ||
      !body?.cohort ||
      !body?.centerName
    ) {
      return res.status(400).json({ error: 'Missing required beneficiary fields.' });
    }

    const created = await createBeneficiaryWithEnrollment({
      fullName: String(body.fullName),
      dateOfBirth: String(body.dateOfBirth),
      gender: String(body.gender),
      guardianName: body.guardianName ? String(body.guardianName) : undefined,
      phone: body.phone ? String(body.phone) : undefined,
      district: String(body.district),
      state: String(body.state),
      educationLevel: String(body.educationLevel),
      householdIncomeBand: String(body.householdIncomeBand || 'Below ₹1.5L / yr'),
      initialProgramCode: String(body.initialProgramCode),
      cohort: String(body.cohort),
      centerName: String(body.centerName),
      enrolledDate: String(body.enrolledDate || new Date().toISOString().slice(0, 10)),
      createdByUid: req.user?.uid,
      recordedBy: req.user?.name || req.user?.email || 'Coordinator',
    });

    res.status(201).json(created);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create beneficiary.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/beneficiaries/:id/enrollments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const beneficiaryId = Number(req.params.id);
    if (!Number.isInteger(beneficiaryId) || beneficiaryId <= 0) {
      return res.status(400).json({ error: 'Invalid beneficiary ID.' });
    }
    const body = req.body;
    if (!body?.programId || !body?.cohort || !body?.centerName || !body?.enrollmentStatus) {
      return res.status(400).json({ error: 'Missing required enrollment fields.' });
    }

    const created = await addEnrollmentAndEvaluate({
      beneficiaryId,
      programId: Number(body.programId),
      cohort: String(body.cohort),
      centerName: String(body.centerName),
      enrolledDate: String(body.enrolledDate || new Date().toISOString().slice(0, 10)),
      exitDate: body.exitDate ? String(body.exitDate) : null,
      enrollmentStatus: String(body.enrollmentStatus),
      attendancePct:
        body.attendancePct !== undefined ? Number(body.attendancePct) : 90,
      assessmentScore:
        body.assessmentScore !== undefined && body.assessmentScore !== ''
          ? Number(body.assessmentScore)
          : null,
      outcomeSummary: body.outcomeSummary ? String(body.outcomeSummary) : undefined,
      recordedBy: req.user?.name || req.user?.email || 'Coordinator',
    });

    res.status(201).json(created);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to add enrollment.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/enrollments/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const enrollmentId = Number(req.params.id);
    if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
      return res.status(400).json({ error: 'Invalid enrollment ID.' });
    }
    const body = req.body;
    if (!body?.enrollmentStatus) {
      return res.status(400).json({ error: 'enrollmentStatus is required.' });
    }

    const updated = await updateEnrollmentStatus(enrollmentId, {
      enrollmentStatus: String(body.enrollmentStatus),
      exitDate: body.exitDate !== undefined ? (body.exitDate ? String(body.exitDate) : null) : undefined,
      assessmentScore:
        body.assessmentScore !== undefined && body.assessmentScore !== ''
          ? Number(body.assessmentScore)
          : undefined,
      attendancePct:
        body.attendancePct !== undefined && body.attendancePct !== ''
          ? Number(body.attendancePct)
          : undefined,
      outcomeSummary:
        body.outcomeSummary !== undefined ? String(body.outcomeSummary) : undefined,
      recordedBy: req.user?.name || req.user?.email || 'Coordinator',
    });

    res.json(updated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update enrollment.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/beneficiaries/:id/events', requireAuth, async (req: AuthRequest, res) => {
  try {
    const beneficiaryId = Number(req.params.id);
    if (!Number.isInteger(beneficiaryId) || beneficiaryId <= 0) {
      return res.status(400).json({ error: 'Invalid beneficiary ID.' });
    }
    const body = req.body;
    if (!body?.title || !body?.eventType) {
      return res.status(400).json({ error: 'Event title and type are required.' });
    }

    const created = await logBeneficiaryEvent({
      beneficiaryId,
      programId: body.programId ? Number(body.programId) : null,
      eventType: String(body.eventType),
      title: String(body.title),
      notes: body.notes ? String(body.notes) : undefined,
      eventDate: String(body.eventDate || new Date().toISOString().slice(0, 10)),
      recordedBy: req.user?.name || req.user?.email || 'Coordinator',
    });

    res.status(201).json(created);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to record event.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/transitions', requireAuth, async (req, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
    const pageSize = typeof req.query.pageSize === 'string' ? Number(req.query.pageSize) : 50;
    const data = await listTransitions({
      statusFilter: status,
      page: Number.isFinite(page) ? page : 1,
      pageSize: Number.isFinite(pageSize) ? pageSize : 50,
    });
    res.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load transitions.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/transitions/evaluate', requireAuth, async (_req, res) => {
  try {
    const result = await runOrganizationWideEligibilityScan();
    res.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to evaluate eligibility.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/transitions/:id/action', requireAuth, async (req: AuthRequest, res) => {
  try {
    const transitionId = Number(req.params.id);
    if (!Number.isInteger(transitionId) || transitionId <= 0) {
      return res.status(400).json({ error: 'Invalid transition ID.' });
    }
    const action = req.body?.action;
    if (action !== 'refer' && action !== 'enroll' && action !== 'dismiss') {
      return res.status(400).json({ error: 'Invalid transition action.' });
    }

    const updated = await processTransitionAction(transitionId, action, {
      cohort: req.body?.cohort ? String(req.body.cohort) : undefined,
      centerName: req.body?.centerName ? String(req.body.centerName) : undefined,
      notes: req.body?.notes ? String(req.body.notes) : undefined,
      reviewerUid: req.user?.uid,
      reviewerName: req.user?.name || req.user?.email || 'Coordinator',
    });

    res.json(updated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to process transition.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/reports/summary', requireAuth, async (req, res) => {
  try {
    const district = typeof req.query.district === 'string' ? req.query.district : undefined;
    const stage = typeof req.query.stage === 'string' ? req.query.stage : undefined;
    const data = await getReportingSummary({ district, stage });
    res.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to build report summary.';
    res.status(500).json({ error: message });
  }
});

function sanitizeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

app.get('/api/reports/export.csv', requireAuth, async (req, res) => {
  try {
    const district = typeof req.query.district === 'string' ? req.query.district : undefined;
    const stage = typeof req.query.stage === 'string' ? req.query.stage : undefined;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="nirmaan-lifecycle-report-${new Date().toISOString().slice(0, 10)}.csv"`
    );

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
    ].join(',');
    res.write(header + '\n');

    const BATCH_SIZE = 1000;
    let offset = 0;
    while (true) {
      const batch = await exportBeneficiariesBatch(
        { district, stage },
        offset,
        BATCH_SIZE
      );
      if (batch.length === 0) break;

      const chunk = batch
        .map((b) =>
          [
            sanitizeCsvCell(b.nirmaanId),
            sanitizeCsvCell(b.fullName),
            b.age,
            sanitizeCsvCell(b.gender),
            sanitizeCsvCell(b.district),
            sanitizeCsvCell(b.state),
            sanitizeCsvCell(b.educationLevel),
            sanitizeCsvCell(b.currentStage),
            sanitizeCsvCell(b.status),
            sanitizeCsvCell(b.journey),
          ].join(',')
        )
        .join('\n');
      res.write(chunk + '\n');

      if (batch.length < BATCH_SIZE) break;
      offset += BATCH_SIZE;
    }

    res.end();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to export CSV.';
    if (!res.headersSent) {
      res.status(500).json({ error: message });
    } else {
      res.end();
    }
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nirmaan One Platform running on http://localhost:${PORT}`);
  });
}

startServer();
