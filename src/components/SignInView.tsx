import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import type { AppRole } from '../types.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

const PORTAL_OPTIONS: Array<{
  role: AppRole;
  label: string;
  summary: string;
  icon: typeof Shield;
}> = [
  {
    role: 'ADMIN',
    label: 'Admin',
    summary:
      'Full platform access: approvals, enrollments, transitions, reports, and user role management.',
    icon: Shield,
  },
  {
    role: 'REGISTRY',
    label: 'Registry',
    summary:
      'Shared beneficiary directory, dossiers, transition tracking, and submitting new registrations.',
    icon: ClipboardList,
  },
  {
    role: 'BENEFICIARY',
    label: 'Beneficiary',
    summary:
      'Personal Nirmaan ID portal: view your enrolled programs, progress, and learning history.',
    icon: GraduationCap,
  },
];

export function SignInView() {
  const { signInWithGoogle, authError } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [selectedPortal, setSelectedPortal] = useState<AppRole>('ADMIN');

  const activePortal =
    PORTAL_OPTIONS.find((opt) => opt.role === selectedPortal) ||
    PORTAL_OPTIONS[0];

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-12 items-stretch">
      <div className="lg:col-span-6 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-gradient-to-br from-[#F2F7FD] via-[#FFFFFF] to-[#FEF9EB] border-b lg:border-b-0 lg:border-r border-[#D0DCEB]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png"
              alt="Nirmaan One"
              className="w-9 h-9 rounded-lg border border-[#D0DCEB] bg-white p-0.5 shrink-0 object-contain"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#184078] whitespace-nowrap">
              Nirmaan <span className="text-[#10B0E0]">One</span>
            </span>
          </div>
          <span className="text-xs font-medium text-[#2F496B] whitespace-nowrap">
            nirmaan.org
          </span>
        </div>

        <div className="max-w-lg my-12 lg:my-0">
          <p className="text-xs font-semibold text-[#0B8AB3] mb-3">
            Lifecycle Beneficiary Tracking System
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl font-bold text-[#184078] tracking-tight leading-tight mb-5"
            style={{ textWrap: 'balance' }}
          >
            One unified journey from classroom to sustainable livelihood.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed mb-8">
            Track every child and youth under a single Nirmaan ID across School
            Adoption, Digital Bridge, Skill Development, and Impact Hiring—so no
            student falls through the gap between programs.
          </p>

          <div className="space-y-4">
            <div className="space-y-2.5">
              <div
                className="grid grid-cols-3 gap-1 p-1 bg-[#E6EEF8] border border-[#D0DCEB] rounded-xl"
                role="tablist"
                aria-label="Select user portal"
              >
                {PORTAL_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = selectedPortal === opt.role;
                  return (
                    <button
                      key={opt.role}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedPortal(opt.role)}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#184078] text-white shadow-xs'
                          : 'text-[#2F496B] hover:text-[#184078] hover:bg-white/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#2F496B] bg-[#F4F8FC] border border-[#D0DCEB] rounded-lg px-3.5 py-2.5 leading-relaxed">
                {activePortal.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => signInWithGoogle(selectedPortal)}
                className="inline-flex items-center justify-center gap-3 px-6 py-3 min-h-[44px] bg-[#184078] hover:bg-[#12315C] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#184078]"
              >
                <span>Sign in with Google ({activePortal.label})</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <PWAInstallButton variant="signin" />
            </div>

            {authError && (
              <p className="text-sm text-[#B91C1C] bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
                {authError}
              </p>
            )}

            <div className="flex items-center gap-2 text-xs text-[#2F496B] pt-2">
              <ShieldCheck
                className="w-4 h-4 text-[#10B0E0] shrink-0"
                aria-hidden="true"
              />
              <span>
                Opens Google account chooser; workspace access is enforced by your assigned role in Nirmaan One.
              </span>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-[#D0DCEB] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#2F496B]">
          <span>School Adoption</span>
          <span aria-hidden="true">·</span>
          <span>Digital Bridge</span>
          <span aria-hidden="true">·</span>
          <span>Skill Development</span>
          <span aria-hidden="true">·</span>
          <span>Impact Hiring</span>
        </div>
      </div>

      <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-screen bg-[#184078] overflow-hidden">
        {!imgError ? (
          <img
            src="/src/assets/images/nirmaan_school_adoption_1796641800772.jpg"
            alt="Students learning together in a Nirmaan School Adoption classroom"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#184078] via-[#12315C] to-[#0E2444] p-12 text-center">
            <BookOpen
              className="w-12 h-12 text-[#10B0E0] mb-4"
              aria-hidden="true"
            />
            <p className="font-display text-lg font-semibold text-white">
              Nirmaan School Adoption &amp; Youth Skilling
            </p>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D2345]/90 via-[#184078]/35 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-12 text-white">
          <p className="text-xs font-medium text-[#F8B810] mb-2">
            Cross-Program Continuity
          </p>
          <p className="font-display text-xl sm:text-2xl font-semibold leading-snug max-w-lg mb-3">
            Identify when a School Adoption graduate is ready for Skill Development or Impact Hiring automatically.
          </p>
          <p className="text-xs text-sky-100/85">
            Powered by open-source PostgreSQL, Drizzle ORM, React, and Node.js
          </p>
        </div>
      </div>
    </div>
  );
}
