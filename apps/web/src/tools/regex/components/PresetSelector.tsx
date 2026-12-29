import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { Dialog } from '@/components/ui/Dialog';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';
import { PRESETS_BY_CATEGORY, type RegexPreset } from '../regex-presets';

const CATEGORIES = ['validation', 'extraction', 'formatting'] as const;

interface PresetSelectorProps {
  onSelect: (preset: RegexPreset) => void;
}

/** Button with a dialog that lists the presets by category */
export function PresetSelector({ onSelect }: PresetSelectorProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button aria-haspopup="dialog" onClick={() => setIsOpen(true)}>
        {t('tool.regex.presets')}
      </Button>
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('tool.regex.presets')}
        size="lg"
      >
        <div className="space-y-4">
          {CATEGORIES.map((category) => (
            <section key={category}>
              <h3 className="mb-1 text-sm font-semibold">
                {t(`tool.regex.${category}`)}
              </h3>
              <div className="grid gap-1 sm:grid-cols-2">
                {PRESETS_BY_CATEGORY[category].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelect(preset);
                      setIsOpen(false);
                    }}
                    className={cn(
                      'min-w-0 cursor-pointer rounded-md border border-line px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-surface-hover',
                      FOCUS_RING_INSET
                    )}
                  >
                    <span className="block font-medium">{preset.name}</span>{' '}
                    <span className="block text-xs text-muted">
                      {preset.description}
                    </span>{' '}
                    <span
                      className="block truncate font-mono text-xs text-muted"
                      title={preset.pattern}
                    >
                      {preset.pattern}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </Dialog>
    </>
  );
}
