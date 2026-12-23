// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { STAGE_LABELS, Stage } from '../types';

interface ProgressBarProps {
  currentStage: Stage;
  visitedStages: Stage[];
  onSelectStage: (stage: Stage) => void;
}

export function ProgressBar({ currentStage, visitedStages, onSelectStage }: ProgressBarProps) {
  return (
    <nav
      aria-label="Story stages"
      className="w-full overflow-x-auto no-scrollbar border-b border-[#f5efe2]/12 bg-[#0a1b21]"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-1.5 px-4 py-2.5">
        {STAGE_LABELS.map((item, idx) => {
          const isActive = item.stage === currentStage;
          const isDone = !isActive && (item.stage < currentStage || visitedStages.includes(item.stage));
          return (
            <div key={item.stage} className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => onSelectStage(item.stage)}
                aria-label={`Go to stage ${item.stage}: ${item.label}${isDone ? ' (completed)' : ''}`}
                aria-current={isActive ? 'step' : undefined}
                className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#f4b942] text-[#081418] font-bold'
                    : isDone
                      ? 'text-[#ffd778] border border-[#f4b942]/30 hover:bg-[#f4b942]/12'
                      : 'text-[#f5efe2]/72 hover:text-[#f5efe2] hover:bg-[#f5efe2]/8'
                }`}
              >
                <span className="font-mono text-sm mr-1">
                  {isDone ? '✓' : item.stage}
                </span>
                {item.label}
              </button>
              {idx < STAGE_LABELS.length - 1 && (
                <span aria-hidden="true" className="mx-1 text-[#f5efe2]/25 text-sm select-none">
                  ›
                </span>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
