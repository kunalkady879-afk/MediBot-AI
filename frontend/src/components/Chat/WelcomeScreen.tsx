import React from 'react';
import { motion } from 'framer-motion';
import {
  Apple,
  Brain,
  HeartPulse,
  Pill,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { SUGGESTED_PROMPT_CATEGORIES } from '../../features/conversations/suggestions';
import type { SuggestedPromptCategory } from '../../types/chat';
import { BrandLogo } from '../Common/BrandLogo';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

const ICON_MAP: Record<
  SuggestedPromptCategory['iconName'],
  React.FC<{ className?: string }>
> = {
  stethoscope: Stethoscope,
  pill: Pill,
  apple: Apple,
  'heart-pulse': HeartPulse,
  'shield-alert': ShieldAlert,
  brain: Brain,
};

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onSelectPrompt,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-border bg-brand-card shadow-subtle">
        <BrandLogo size={40} />
      </div>

      <h1 className="mt-5 text-center text-2xl font-semibold tracking-tight text-brand-text sm:text-3xl">
        How can I help you today?
      </h1>
      <p className="mt-2 max-w-xl text-center text-sm leading-relaxed text-brand-muted sm:text-base">
        Ask me anything about health, medicine, symptoms, or general wellness.
      </p>

      <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SUGGESTED_PROMPT_CATEGORIES.map((category) => {
          const Icon = ICON_MAP[category.iconName];
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectPrompt(category.prompt)}
              className="group flex flex-col items-start rounded-2xl border border-brand-border bg-brand-card p-4 text-left transition-all hover:border-brand-accent hover:bg-brand-accent-soft/40 focus-visible:border-brand-accent"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent transition-transform group-hover:scale-105">
                <Icon className="h-4 w-4" />
              </div>
              <h2 className="mt-3 text-sm font-semibold text-brand-text">
                {category.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                {category.description}
              </p>
            </button>
          );
        })}
      </div>

      <p className="mt-6 max-w-xl text-center text-xs text-brand-muted">
        Click any topic above to insert a starter question, or type your own
        question below. MediBot AI provides educational information, not a
        medical diagnosis.
      </p>
    </motion.div>
  );
};
