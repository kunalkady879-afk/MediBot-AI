import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '../../types/theme';

interface ThemeToggleProps {
  preference: ThemePreference;
  onChange: (theme: ThemePreference) => void;
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  preference,
  onChange,
  compact = false,
}) => {
  const options: Array<{
    value: ThemePreference;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { value: 'light', label: 'Light theme', icon: Sun },
    { value: 'dark', label: 'Dark theme', icon: Moon },
    { value: 'system', label: 'System theme', icon: Monitor },
  ];

  return (
    <div
      className="inline-flex items-center rounded-xl border border-brand-border bg-brand-bg p-1"
      role="group"
      aria-label="Theme selection"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const isActive = preference === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-label={opt.label}
            aria-pressed={isActive}
            title={opt.label}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isActive
                ? 'bg-brand-card text-brand-accent shadow-subtle'
                : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {!compact && <span className="capitalize">{opt.value}</span>}
          </button>
        );
      })}
    </div>
  );
};
