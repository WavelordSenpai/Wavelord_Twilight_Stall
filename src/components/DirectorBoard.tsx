// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { ArrowDown, ArrowUp } from 'lucide-react';
import { DIRECTOR_BLOCK_META, DirectorBlockId } from '../types';

export interface DirectorBoardProps {
  order: DirectorBlockId[];
  onMove: (index: number, delta: -1 | 1) => void;
  heading?: string;
  helperText?: string;
  blockLabels?: Partial<Record<DirectorBlockId, { title: string; subtitle: string }>>;
}

/**
 * Reusable Director Board component.
 * Drop into any future story (e.g., "The Midnight Library") with custom blockLabels.
 */
export function DirectorBoard({
  order,
  onMove,
  heading = 'Director Board',
  helperText = 'You are the director. Re-order the story.',
  blockLabels,
}: DirectorBoardProps) {
  return (
    <div className="rounded-2xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-xl font-semibold text-[#fff5dc]">{heading}</h3>
        <span className="text-sm text-[#f5efe2]/70">Up / Down to reorder</span>
      </div>
      <p className="text-sm text-[#f5efe2]/80 pb-1">{helperText}</p>

      <ol className="divide-y divide-[#f5efe2]/12 border-t border-[#f5efe2]/12">
        {order.map((blockId, index) => {
          const fallbackMeta = DIRECTOR_BLOCK_META[blockId];
          const title = blockLabels?.[blockId]?.title ?? fallbackMeta.title;
          const subtitle = blockLabels?.[blockId]?.subtitle ?? fallbackMeta.subtitle;
          return (
            <li key={blockId} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-base font-semibold text-[#fff5dc] break-words">
                  <span className="font-mono text-sm text-[#ffd778] mr-2">{index + 1}.</span>
                  {title}
                </p>
                <p className="text-sm text-[#f5efe2]/72 break-words">{subtitle}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMove(index, -1)}
                  aria-label={`Move ${title} up`}
                  className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2] hover:border-[#f4b942] disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  disabled={index === order.length - 1}
                  onClick={() => onMove(index, 1)}
                  aria-label={`Move ${title} down`}
                  className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2] hover:border-[#f4b942] disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ArrowDown className="w-5 h-5" />
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
