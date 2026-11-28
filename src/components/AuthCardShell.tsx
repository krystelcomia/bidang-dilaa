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

/** Shared centered frosted-glass card layout over the crisp auth backdrop image. */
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
      <section className="relative flex-1 overflow-hidden bg-white py-5 px-3 sm:px-5 flex items-center justify-center">
        {/* Background illustration kept sharp and unstretched at natural aspect ratio */}
        <img
          src="/images/auth-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />
        {/* Soft white veil so the background photo recedes gently without disappearing */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/50 via-white/40 to-white/50 dark:from-slate-950/75 dark:via-slate-950/65 dark:to-slate-950/80 pointer-events-none"
        />

        <div
          className={`relative z-10 w-full min-w-0 ${cardWidthClass} sm:min-h-[580px] flex flex-col justify-center bg-white/70 dark:bg-slate-900/85 backdrop-blur-xl rounded-[1.75rem] shadow-[0_20px_55px_-15px_rgba(30,58,138,0.22)] border border-white/85 dark:border-slate-700/80 ring-1 ring-slate-200/40 dark:ring-slate-700/50 px-6 py-7 sm:px-10 sm:py-8 animate-fade-up`}
        >
          <div className={`${headerSpacingClass} text-center`}>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/75 border border-blue-200/70 backdrop-blur-sm text-[11px] font-bold uppercase tracking-wider text-blue-700 mb-3 shadow-2xs">
              {badgeIcon}
              <span>{badgeText}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {title}
            </h1>
            <p className={`text-sm text-slate-600 mt-2 ${subtitleWidthClass} mx-auto`}>
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </section>
    </PublicLayout>
  );
}
