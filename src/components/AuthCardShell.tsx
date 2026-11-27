import React from 'react';
import { PublicLayout } from './PublicLayout';

interface AuthCardShellProps {
  badgeIcon: React.ReactNode;
  badgeText: string;
  title: string;
  subtitle: string;
  cardWidthClass?: string;
  subtitleWidthClass?: string;
  headerSpacingClass?: string;
  children: React.ReactNode;
}

/** Shared centered card layout over a subtly blurred backdrop for public auth pages. */
export function AuthCardShell({
  badgeIcon,
  badgeText,
  title,
  subtitle,
  cardWidthClass = 'max-w-[460px]',
  subtitleWidthClass = 'max-w-sm',
  headerSpacingClass = 'mb-7',
  children,
}: AuthCardShellProps) {
  return (
    <PublicLayout>
      <section className="relative flex-1 overflow-hidden bg-slate-900 py-10 sm:py-14 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        {/* Softly blurred classroom/student backdrop */}
        <img
          src="/images/login-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center scale-105 blur-[4px] opacity-90 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-950/45 via-blue-950/30 to-slate-950/50 backdrop-blur-[1px] pointer-events-none"
        />

        <div
          className={`relative z-10 w-full ${cardWidthClass} bg-white rounded-[1.75rem] shadow-2xl shadow-slate-950/25 border border-white/80 p-7 sm:p-9 animate-fade-up`}
        >
          <div className={`${headerSpacingClass} text-center`}>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[11px] font-bold uppercase tracking-wider text-blue-700 mb-3">
              {badgeIcon}
              <span>{badgeText}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {title}
            </h1>
            <p className={`text-sm text-slate-500 mt-1.5 ${subtitleWidthClass} mx-auto`}>
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </section>
    </PublicLayout>
  );
}
