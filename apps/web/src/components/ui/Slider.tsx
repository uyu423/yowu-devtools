import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { cn } from '@/lib/utils';
import { FOCUS_RING } from './controlStyles';
import { useField } from './fieldContext';

interface SliderProps {
  value: number;
  /** Gets the new value once, when the user has finished */
  onChange: (value: number) => void;
  /** Gets every value while the user drags or holds a key */
  onDrag?: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** What an arrow key changes. Page up and down change 10 times as much. */
  keyStep?: number;
  /** Name if there is no `Field` around it */
  label?: string;
  /** The value as screen readers say it, for example "1:05" */
  formatValue?: (value: number) => string;
  disabled?: boolean;
  /** For layout only */
  className?: string;
}

/** For a value that is found by trying. An exact one also needs a field. */
export function Slider({
  value,
  onChange,
  onDrag,
  min,
  max,
  step = 1,
  keyStep = step,
  label,
  formatValue = String,
  disabled,
  className,
}: SliderProps) {
  const { control } = useField();
  const inputRef = useRef<HTMLInputElement>(null);
  /** The value until the user lets go */
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? value;

  const change = (next: number) => {
    setDraft(next);
    onDrag?.(next);
  };
  const finish = () => {
    if (draft === null) return;
    setDraft(null);
    if (draft !== value) onChange(draft);
  };

  // The browser sends "change" at the end of a drag. React has only "input" for it.
  const handleNativeChange = useEffectEvent(finish);
  useEffect(() => {
    const input = inputRef.current;
    const listener = () => handleNativeChange();
    input?.addEventListener('change', listener);
    return () => input?.removeEventListener('change', listener);
  }, []);

  const handleKeyDown = (event: KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowLeft: shown - keyStep,
      ArrowDown: shown - keyStep,
      ArrowRight: shown + keyStep,
      ArrowUp: shown + keyStep,
      PageDown: shown - 10 * keyStep,
      PageUp: shown + 10 * keyStep,
      Home: min,
      End: max,
    };
    if (!(event.key in targets)) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    change(Math.min(max, Math.max(min, targets[event.key])));
  };

  return (
    <input
      {...control}
      ref={inputRef}
      type="range"
      aria-label={label}
      aria-valuetext={formatValue(shown)}
      min={min}
      max={max}
      step={step}
      value={shown}
      disabled={disabled}
      onChange={(event) => change(event.target.valueAsNumber)}
      onKeyDown={handleKeyDown}
      onPointerUp={finish}
      onPointerCancel={finish}
      onKeyUp={finish}
      onBlur={finish}
      className={cn(
        'h-6 w-full min-w-0 cursor-pointer rounded-sm accent-accent pointer-coarse:h-11',
        'disabled:cursor-not-allowed disabled:opacity-50',
        FOCUS_RING,
        className
      )}
    />
  );
}
