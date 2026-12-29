import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';

export interface EditableRow {
  id: string;
  key: string;
  value: string;
  /** Without it the rows cannot be switched off */
  enabled?: boolean;
}

interface KeyValueEditorProps<T extends EditableRow> {
  items: T[];
  onChange: (items: T[]) => void;
  /** Makes the empty row that "Add" appends */
  createItem: () => T;
  /** Name of the first column. Default: "Key". */
  keyLabel?: string;
  /** Text of the button that adds a row. Default: "Add". */
  addLabel?: string;
  keySuggestions?: readonly string[];
  valueSuggestions?: readonly string[];
  /** Number of rows at which "Add" stops, and the message that says so */
  limit?: { count: number; message: string };
  /** Replaces the last row with an empty one instead of removing it */
  keepsOneRow?: boolean;
  disabled?: boolean;
}

/*
 * The panel can be narrow in a wide window, so the layout depends on the width of the
 * editor: the value stands below the name until there is enough space for one line.
 * minmax(0, …) lets the fields become narrower than their default size.
 */
const LAYOUTS = {
  switchable: {
    row: 'grid-cols-[2rem_minmax(0,1fr)] [@container(min-width:20rem)]:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_2rem]',
    key: 'col-start-2',
    value: 'col-start-2 [@container(min-width:20rem)]:col-start-3',
    // Below the checkbox in the narrow layout
    remove:
      'col-start-1 row-start-2 [@container(min-width:20rem)]:col-start-4 [@container(min-width:20rem)]:row-start-1',
  },
  plain: {
    row: 'grid-cols-[minmax(0,1fr)_2rem] [@container(min-width:20rem)]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem]',
    key: 'col-start-1',
    value: 'col-start-1 [@container(min-width:20rem)]:col-start-2',
    remove:
      'col-start-2 row-start-1 [@container(min-width:20rem)]:col-start-3',
  },
};

const ROW = 'grid items-center gap-x-2 gap-y-1';

/** Rows of names and values, for parameters, headers and form fields */
export function KeyValueEditor<T extends EditableRow>({
  items,
  onChange,
  createItem,
  keyLabel,
  addLabel,
  keySuggestions,
  valueSuggestions,
  limit,
  keepsOneRow = false,
  disabled = false,
}: KeyValueEditorProps<T>) {
  const { t } = useI18n();
  const id = useId();
  const addRef = useRef<HTMLButtonElement>(null);
  /** The row the user has just added takes the focus */
  const [addedId, setAddedId] = useState<string | null>(null);

  const nameLabel = keyLabel ?? t('common.keyValue.key');
  const valueLabel = t('common.keyValue.value');
  const isFull = limit !== undefined && items.length >= limit.count;
  const layout = items.some((item) => item.enabled !== undefined)
    ? LAYOUTS.switchable
    : LAYOUTS.plain;

  const change = (changed: T, part: Partial<EditableRow>) =>
    onChange(items.map((item) => (item.id === changed.id ? { ...item, ...part } : item)));

  const add = () => {
    const item = createItem();
    setAddedId(item.id);
    onChange([...items, item]);
  };

  const remove = (removed: T) => {
    const rest = items.filter((item) => item.id !== removed.id);
    // The button with the focus goes away, and at the limit "Add" is disabled until then
    flushSync(() => onChange(keepsOneRow && rest.length === 0 ? [createItem()] : rest));
    addRef.current?.focus();
  };

  const suggestions = (listId: string, values?: readonly string[]) =>
    values && (
      <datalist id={listId}>
        {values.map((value) => (
          <option key={value} value={value} />
        ))}
      </datalist>
    );

  return (
    <div className="space-y-2 [container-type:inline-size]">
      {items.length > 0 && (
        <div aria-hidden className={cn(ROW, layout.row, 'text-xs font-medium text-muted')}>
          <span className={layout.key}>{nameLabel}</span>
          <span className={layout.value}>{valueLabel}</span>
        </div>
      )}

      {items.map((item) => (
        <div key={item.id} className={cn(ROW, layout.row)}>
          {item.enabled !== undefined && (
            // The label makes the target larger than the box
            <label className="flex size-8 items-center justify-center">
              <Checkbox
                aria-label={t('common.enable')}
                checked={item.enabled}
                onChange={(enabled) => change(item, { enabled })}
                disabled={disabled}
              />
            </label>
          )}
          <Input
            size="sm"
            aria-label={nameLabel}
            placeholder={nameLabel}
            value={item.key}
            onChange={(event) => change(item, { key: event.target.value })}
            list={keySuggestions && `${id}-keys`}
            autoFocus={item.id === addedId}
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            className={cn(layout.key, 'font-mono', item.enabled === false && 'text-muted')}
          />
          <Input
            size="sm"
            aria-label={valueLabel}
            placeholder={valueLabel}
            value={item.value}
            onChange={(event) => change(item, { value: event.target.value })}
            list={valueSuggestions && `${id}-values`}
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            className={cn(layout.value, 'font-mono', item.enabled === false && 'text-muted')}
          />
          <IconButton
            icon={Trash2}
            size="sm"
            label={t('common.keyValue.remove')}
            onClick={() => remove(item)}
            disabled={disabled}
            className={layout.remove}
          />
        </div>
      ))}
      {suggestions(`${id}-keys`, keySuggestions)}
      {suggestions(`${id}-values`, valueSuggestions)}

      <Button
        ref={addRef}
        variant="ghost"
        size="sm"
        icon={Plus}
        onClick={add}
        disabled={disabled || isFull}
      >
        {addLabel ?? t('common.keyValue.add')}
      </Button>
      {isFull && <p className="text-xs text-warning-text">{limit.message}</p>}
    </div>
  );
}
