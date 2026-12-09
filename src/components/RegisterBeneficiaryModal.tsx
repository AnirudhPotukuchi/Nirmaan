import { useState, FormEvent } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import {
  ALLOWED_EDUCATION_LEVELS,
  ALLOWED_GENDERS,
  ALLOWED_INCOME_BANDS,
  validateBeneficiaryRegistrationInput,
  type BeneficiaryFieldErrors,
  type BeneficiaryRegistrationFields,
} from '../lib/validation.ts';
import { getDistrictsForState, INDIA_STATES } from '../lib/indiaLocations.ts';
import type { Program } from '../types.ts';

interface RegisterBeneficiaryModalProps {
  programs: Program[];
  onClose: () => void;
  onCreated: () => void;
  requiresApproval?: boolean;
}

export function RegisterBeneficiaryModal({
  programs,
  onClose,
  onCreated,
  requiresApproval = false,
}: RegisterBeneficiaryModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2009-06-15');
  const [gender, setGender] = useState<string>('Female');
  const [guardianName, setGuardianName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const availableDistricts = state ? getDistrictsForState(state) : [];
  const [educationLevel, setEducationLevel] = useState<string>('Grade 10 Completed');
  const [householdIncomeBand, setHouseholdIncomeBand] = useState<string>('Below ₹1.5L / yr');
  const [initialProgramCode, setInitialProgramCode] = useState(
    programs[0]?.code || 'SCH-ADOPT'
  );
  const [cohort, setCohort] = useState('2026-27 Cohort');
  const [centerName, setCenterName] = useState('ZPHS Madhapur, Hyderabad');
  const [enrolledDate, setEnrolledDate] = useState(today);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<BeneficiaryFieldErrors>({});

  const clearFieldError = (field: keyof BeneficiaryRegistrationFields) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const inputClass = (field: keyof BeneficiaryRegistrationFields, extra = '') =>
    `w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
      fieldErrors[field]
        ? 'border-red-500 bg-red-50/40 focus:border-red-600'
        : 'border-slate-300 focus:border-[#184078]'
    } ${extra}`.trim();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = validateBeneficiaryRegistrationInput(
      {
        fullName,
        dateOfBirth,
        gender,
        guardianName,
        phone,
        email,
        district,
        state,
        educationLevel,
        householdIncomeBand,
        initialProgramCode,
        cohort,
        centerName,
        enrolledDate,
      },
      programs.map((p) => p.code)
    );

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setError('Please fix the highlighted validation errors before submitting.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await apiFetch('/api/beneficiaries', {
        method: 'POST',
        body: JSON.stringify(validation.sanitized),
      });
      onCreated();
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to register beneficiary.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-2xl max-h-[94dvh] sm:max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2
              id="register-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Register Unified Beneficiary
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Assigns a single Nirmaan ID that persists across all interventions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {requiresApproval && (
            <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
              Registry submissions are saved as <strong>Pending Approval</strong> until reviewed and approved by an Administrator.
            </div>
          )}
          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError('fullName');
                }}
                placeholder="e.g. Aarav Kulkarni"
                className={inputClass('fullName')}
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Date of Birth *
              </label>
              <input
                type="date"
                required
                max={today}
                value={dateOfBirth}
                onChange={(e) => {
                  setDateOfBirth(e.target.value);
                  clearFieldError('dateOfBirth');
                }}
                className={inputClass('dateOfBirth', 'font-mono tabular-nums')}
              />
              {fieldErrors.dateOfBirth && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.dateOfBirth}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Gender *
              </label>
              <select
                value={gender}
                onChange={(e) => {
                  setGender(e.target.value);
                  clearFieldError('gender');
                }}
                className={inputClass('gender', 'bg-white')}
              >
                {ALLOWED_GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {fieldErrors.gender && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.gender}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Current Education Level *
              </label>
              <select
                value={educationLevel}
                onChange={(e) => {
                  setEducationLevel(e.target.value);
                  clearFieldError('educationLevel');
                }}
                className={inputClass('educationLevel', 'bg-white')}
              >
                {ALLOWED_EDUCATION_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
              {fieldErrors.educationLevel && (
                <p className="text-xs text-red-600 mt-1">
                  {fieldErrors.educationLevel}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Guardian / Parent Name
              </label>
              <input
                type="text"
                maxLength={100}
                value={guardianName}
                onChange={(e) => {
                  setGuardianName(e.target.value);
                  clearFieldError('guardianName');
                }}
                placeholder="Optional"
                className={inputClass('guardianName')}
              />
              {fieldErrors.guardianName && (
                <p className="text-xs text-red-600 mt-1">
                  {fieldErrors.guardianName}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Contact Phone
              </label>
              <input
                type="tel"
                maxLength={20}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearFieldError('phone');
                }}
                placeholder="+91 98480 11204"
                className={inputClass('phone', 'font-mono')}
              />
              {fieldErrors.phone && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Login Email (Beneficiary Portal)
              </label>
              <input
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="student@gmail.com (optional)"
                className={inputClass('email')}
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Once approved, the beneficiary can sign in as Beneficiary using this Google email.
              </p>
              {fieldErrors.email && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                State *
              </label>
              <select
                required
                value={state}
                onChange={(e) => {
                  const nextState = e.target.value;
                  setState(nextState);
                  setDistrict('');
                  clearFieldError('state');
                  clearFieldError('district');
                }}
                className={inputClass('state', 'bg-white')}
              >
                <option value="">Select State / UT...</option>
                {INDIA_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {fieldErrors.state && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.state}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                District *
              </label>
              <select
                required
                disabled={!state}
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  clearFieldError('district');
                }}
                className={inputClass(
                  'district',
                  state ? 'bg-white' : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                )}
              >
                <option value="">
                  {state ? 'Select District...' : 'Select a state first...'}
                </option>
                {availableDistricts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
              {fieldErrors.district && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.district}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Household Income Band
              </label>
              <select
                value={householdIncomeBand}
                onChange={(e) => {
                  setHouseholdIncomeBand(e.target.value);
                  clearFieldError('householdIncomeBand');
                }}
                className={inputClass('householdIncomeBand', 'bg-white')}
              >
                {ALLOWED_INCOME_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
              {fieldErrors.householdIncomeBand && (
                <p className="text-xs text-red-600 mt-1">
                  {fieldErrors.householdIncomeBand}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Entry Program *
              </label>
              <select
                value={initialProgramCode}
                onChange={(e) => {
                  setInitialProgramCode(e.target.value);
                  clearFieldError('initialProgramCode');
                }}
                className={inputClass('initialProgramCode', 'bg-white')}
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.code}>
                    {p.name} ({p.category})
                  </option>
                ))}
              </select>
              {fieldErrors.initialProgramCode && (
                <p className="text-xs text-red-600 mt-1">
                  {fieldErrors.initialProgramCode}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Cohort / Batch *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={cohort}
                onChange={(e) => {
                  setCohort(e.target.value);
                  clearFieldError('cohort');
                }}
                className={inputClass('cohort')}
              />
              {fieldErrors.cohort && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.cohort}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                School / Training Center *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={centerName}
                onChange={(e) => {
                  setCenterName(e.target.value);
                  clearFieldError('centerName');
                }}
                className={inputClass('centerName')}
              />
              {fieldErrors.centerName && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.centerName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Enrollment Date *
              </label>
              <input
                type="date"
                required
                min="2000-01-01"
                value={enrolledDate}
                onChange={(e) => {
                  setEnrolledDate(e.target.value);
                  clearFieldError('enrolledDate');
                }}
                className={inputClass('enrolledDate', 'font-mono tabular-nums')}
              />
              {fieldErrors.enrolledDate && (
                <p className="text-xs text-red-600 mt-1">
                  {fieldErrors.enrolledDate}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 sm:py-2 text-sm font-medium text-white bg-[#184078] hover:bg-[#12315C] disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap text-center"
            >
              {submitting
                ? 'Registering...'
                : requiresApproval
                ? 'Submit for Approval'
                : 'Create Unified Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
