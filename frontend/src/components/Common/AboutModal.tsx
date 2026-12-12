import React, { useEffect } from 'react';
import { PhoneCall, ShieldCheck, Stethoscope, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  disclaimer?: string;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen,
  onClose,
  disclaimer,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-brand-border bg-brand-card p-6 shadow-card medibot-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size={38} />
            <div>
              <h2
                id="about-modal-title"
                className="text-lg font-semibold text-brand-text"
              >
                About MediBot AI
              </h2>
              <p className="text-xs text-brand-muted">
                Your Intelligent Medical Assistant
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text"
            aria-label="Close About dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-brand-text">
          <p className="text-brand-muted">
            MediBot AI is an AI-powered medical and healthcare education
            assistant designed to help explain symptoms, medical conditions,
            medications, nutrition, first aid, and human anatomy in clear,
            accessible language.
          </p>

          <div className="rounded-xl border border-brand-border bg-brand-bg p-4">
            <div className="flex items-center gap-2 font-semibold text-brand-text">
              <Stethoscope className="h-4 w-4 text-brand-accent" />
              <span>Important Medical Disclaimer</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-brand-muted">
              {disclaimer ||
                'MediBot AI provides educational health information only. It is not a licensed doctor, does not provide definitive medical diagnoses, and does not replace qualified healthcare professionals. Never start, stop, or adjust prescribed medication without consulting a doctor or pharmacist.'}
            </p>
          </div>

          <div
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--danger-bg)',
              borderColor: 'var(--danger-border)',
              color: 'var(--danger-text)',
            }}
          >
            <div className="flex items-center gap-2 font-semibold">
              <PhoneCall className="h-4 w-4 shrink-0" />
              <span>Emergency Guidance</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed">
              If you or someone nearby is experiencing severe chest pain,
              difficulty breathing, stroke signs, unconsciousness, severe
              bleeding, seizures, poisoning, or severe allergic reaction, call
              emergency services immediately (<strong>112</strong> in India,{' '}
              <strong>911</strong> in the US/Canada, or your local emergency
              number). MediBot AI&apos;s safety alerts are precautionary and not
              a clinically validated triage tool.
            </p>
          </div>

          <div className="rounded-xl border border-brand-border bg-brand-bg p-4">
            <div className="flex items-center gap-2 font-semibold text-brand-text">
              <ShieldCheck className="h-4 w-4 text-brand-accent" />
              <span>Privacy & Local History</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-brand-muted">
              In version 1, your conversation history and theme preference are
              stored locally in your browser via <code>localStorage</code>.
              Please avoid entering personally identifying details (such as full
              names, phone numbers, IDs, or private medical records).
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-95"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-foreground)',
            }}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
