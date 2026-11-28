import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/** Shared appearance toggle card rendered in Student Profile and Admin Settings. */
export function ThemeToggleCard() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-6 shadow-xs">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
              isDark
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/30'
                : 'bg-blue-50 text-blue-600 border border-blue-100'
            }`}
          >
            {isDark ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
              Tema at Hitsura (Dark Mode)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Lumipat sa pagitan ng maliwanag o madilim na tema para sa mas komportableng pagbabasa.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label={isDark ? 'I-off ang Dark Mode' : 'I-on ang Dark Mode'}
          data-testid="dark-mode-toggle"
          onClick={toggleTheme}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
            isDark
              ? 'bg-blue-600 border-blue-500'
              : 'bg-slate-200 border-slate-300'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
              isDark ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400 font-medium">Kasalukuyang Tema:</span>
        <span
          className={`px-2.5 py-0.5 rounded-full font-bold border ${
            isDark
              ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30'
              : 'bg-blue-50 text-blue-700 border-blue-200'
          }`}
        >
          {isDark ? 'Dark Mode (Aktibo)' : 'Light Mode (Aktibo)'}
        </span>
      </div>
    </div>
  );
}
