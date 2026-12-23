import { X } from 'lucide-react';
import { CREDIT_TOOLS } from '../types';

interface CreditsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CreditsDrawer({ open, onClose }: CreditsDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-[#f4b942]/25 bg-[#0e2026] p-6 text-[#f5efe2] shadow-2xl safe-pb max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#f5efe2]/12">
          <div>
            <p className="text-xs font-medium text-[#f4b942]">Tool Credits</p>
            <h2 id="credits-title" className="mt-1 font-display text-xl font-semibold text-[#f5efe2]">
              Inspired by 12 open-source tools from @syntaix.ai Instagram carousel - AI Film Director
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tool credits"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#f5efe2]/15 text-[#f5efe2]/80 hover:border-[#f4b942]/50 hover:text-[#f5efe2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#f5efe2]/85">
          <p className="text-[#f5efe2]/90">
            These real tools need PC / Python / GPU. Our market is a FREE IN-BROWSER version of the IDEA, for fun, for learning, for people with just a phone.
          </p>

          <div>
            <p className="text-xs font-medium text-[#f4b942] mb-2">
              12 of 13 confirmed — slide 3/15 is unknown and left unguessed
            </p>
            <p className="font-mono text-xs leading-7 text-[#f5efe2]/85">
              {CREDIT_TOOLS.join(' · ')}
            </p>
          </div>

          <div className="pt-3 border-t border-[#f5efe2]/12 text-xs text-[#f5efe2]/65 space-y-1">
            <p>
              Browser APIs used here: speechSynthesis, SpeechRecognition, Web Audio API, HTML5 Canvas, Three.js, MediaRecorder.
            </p>
            <p>
              Free only. No login, no signup, no API key, no server. Creator: Viresh Singh / Wavelord.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
