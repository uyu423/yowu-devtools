import { Loader2 } from 'lucide-react';
import { useNavigationProgress } from '@/hooks/useNavigationProgress';

/** Same as in useNavigationProgress. A page that opens faster shows nothing. */
const SHOW_DELAY_MS = 250;

const FADE_IN = `nprogress-fadein 0.15s ease-out ${SHOW_DELAY_MS}ms forwards`;

/**
 * Bar at the top of the page while another one is loaded. It changes only transform and
 * opacity: the browser animates these also while scripts are busy.
 */
export function NavigationProgress() {
  const { state, wasShown } = useNavigationProgress();
  const isLoading = state === 'loading';
  if (state === 'idle' || (!isLoading && !wasShown)) return null;

  return (
    <>
      <style>{`
        @keyframes nprogress-fadein {
          to { opacity: 1; }
        }
        @keyframes nprogress-fadeout {
          from { opacity: 1; }
        }
        @keyframes nprogress-scale {
          0% { transform: scaleX(0); }
          10% { transform: scaleX(0.3); }
          30% { transform: scaleX(0.5); }
          50% { transform: scaleX(0.65); }
          70% { transform: scaleX(0.78); }
          85% { transform: scaleX(0.86); }
          100% { transform: scaleX(0.9); }
        }
      `}</style>
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-70 h-[3px] opacity-0"
        style={{
          animation: isLoading ? FADE_IN : 'nprogress-fadeout 0.2s ease-out',
        }}
      >
        <div
          className="nprogress-bar h-full origin-left bg-accent"
          style={{
            // Not the class scale-x-0: it sets "scale", which the animation keeps
            transform: 'scaleX(0)',
            animation: `nprogress-scale 12s cubic-bezier(0.25, 0.1, 0.25, 1) ${SHOW_DELAY_MS}ms forwards`,
            // Stays where it is while it fades out
            animationPlayState: isLoading ? 'running' : 'paused',
          }}
        />
      </div>
      {isLoading && (
        <div
          className="pointer-events-none fixed top-2 right-2 z-70 opacity-0"
          style={{ animation: FADE_IN }}
        >
          <Loader2 aria-hidden className="size-4 animate-spin text-accent" />
        </div>
      )}
    </>
  );
}
