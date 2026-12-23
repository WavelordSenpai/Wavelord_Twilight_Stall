// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import React, { Component, ReactNode, Suspense } from 'react';
import { RoofColor, TimeOfDay } from '../types';
import { FallbackStall2D } from './FallbackStall2D';

const LazyStallBuilder3D = React.lazy(() => import('./StallBuilder3D'));

interface StallViewportProps {
  roofColor: RoofColor;
  signText: string;
  lanternsOn: boolean;
  timeOfDay: TimeOfDay;
  focusSign?: boolean;
  onInteract?: () => void;
  className?: string;
}

class StallErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/** Lazy-loads Three.js strictly when Stage 3 or Stage 5 renders, with 2D Canvas fallback. */
export function StallViewport(props: StallViewportProps) {
  const fallback2D = (
    <FallbackStall2D
      roofColor={props.roofColor}
      signText={props.signText}
      lanternsOn={props.lanternsOn}
      timeOfDay={props.timeOfDay}
      className={props.className}
    />
  );

  return (
    <StallErrorBoundary fallback={fallback2D}>
      <Suspense
        fallback={
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#09191f] text-[#ffd778]">
            <p className="font-display text-lg font-semibold">Lighting the lanterns...</p>
            <p className="text-sm text-[#f5efe2]/70">Loading 3D stall view</p>
          </div>
        }
      >
        <LazyStallBuilder3D {...props} />
      </Suspense>
    </StallErrorBoundary>
  );
}
