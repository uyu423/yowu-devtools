import { useId, type ReactNode, type Ref } from 'react';
import { CircleAlert } from 'lucide-react';
import { FieldContext } from '@/components/ui/fieldContext';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';

interface RequestBarProps<M extends string> {
  methods: readonly M[];
  method: M;
  onMethodChange: (method: M) => void;
  /** Name of the text field. Default: "URL". */
  label?: string;
  value: string;
  onChange: (value: string) => void;
  /** Gets the pasted text instead of the field */
  onPaste?: (text: string) => void;
  /** The user has left the field or pressed Enter in it */
  onCommit?: () => void;
  /** Enter in the field, after `onCommit`: the main action of the tool */
  onSubmit?: () => void;
  placeholder?: string;
  /** What is wrong with the text, or missing */
  error?: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  /** The `RunButton` */
  action: ReactNode;
}

const LABEL = 'row-start-1 text-sm font-medium text-foreground';

/** Method, address and main action of a request tool */
export function RequestBar<M extends string>({
  methods,
  method,
  onMethodChange,
  label,
  value,
  onChange,
  onPaste,
  onCommit,
  onSubmit,
  placeholder,
  error,
  disabled = false,
  inputRef,
  action,
}: RequestBarProps<M>) {
  const { t } = useI18n();
  const id = useId();
  const methodLabelId = `${id}-method-label`;

  // One grid for both labels, so that the button lines up with the fields
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-2 gap-y-1 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
      <label id={methodLabelId} htmlFor={`${id}-method`} className={LABEL}>
        {t('common.request.method')}
      </label>
      <FieldContext
        value={{ labelId: methodLabelId, control: { id: `${id}-method` } }}
      >
        <Select
          size="md"
          value={method}
          onChange={onMethodChange}
          options={methods.map((name) => ({ value: name, label: name }))}
          disabled={disabled}
          className="row-start-2"
        />
      </FieldContext>

      <label htmlFor={`${id}-address`} className={LABEL}>
        {label ?? t('common.request.url')}
      </label>
      <Input
        ref={inputRef}
        id={`${id}-address`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onPaste={
          onPaste &&
          ((event) => {
            event.preventDefault();
            // Spaces around a URL or a command are never meant
            onPaste(event.clipboardData.getData('text').trim());
          })
        }
        onBlur={onCommit}
        onKeyDown={(event) => {
          // With Ctrl or ⌘ it is the shortcut that runs the request
          const isShortcut = event.ctrlKey || event.metaKey;
          // Enter also confirms the characters of an input method, such as Hangul
          if (event.key !== 'Enter' || isShortcut) return;
          if (event.nativeEvent.isComposing) return;
          onCommit?.();
          onSubmit?.();
        }}
        placeholder={placeholder}
        disabled={disabled}
        isCode
        trimsPaste
        inputMode="url"
        enterKeyHint={onSubmit && 'go'}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="row-start-2 font-mono"
      />

      <div className="col-span-2 row-start-4 mt-1 flex sm:col-span-1 sm:col-start-3 sm:row-start-2 sm:mt-0">
        {action}
      </div>

      {/* Always there, so that a new error is announced */}
      <div aria-live="polite" className="col-span-full row-start-3">
        {error && (
          <p
            id={`${id}-error`}
            className="flex items-start gap-1 text-xs text-danger-text"
          >
            <CircleAlert aria-hidden className="size-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
