import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Notice } from '@/components/common/Notice';
import {
  PresetDialog,
  type PresetDialogProps,
} from '@/components/common/PresetDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatDate } from '@/lib/format';
import type { PipelinePreset } from './pipelinePreset';

export interface PipelinePresetDialogProps<S>
  extends Omit<
    PresetDialogProps<PipelinePreset<S>>,
    'title' | 'children' | 'renderPreset' | 't'
  > {
  onAddPreset: (name: string, description: string, settings: S) => void;
  /** The settings on the screen, which a new preset gets */
  settings: S;
  /** Names of the steps that are switched on */
  getSteps: (settings: S) => string[];
}

const DAY_WITH_MONTH_NAME: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
};

/** Presets of Image Studio and Video Studio: a name for the current settings */
export function PipelinePresetDialog<S extends { exportFormat: string }>({
  onSelect,
  onAddPreset,
  settings,
  getSteps,
  ...props
}: PipelinePresetDialogProps<S>) {
  const { t, locale } = useI18n();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const nameRef = useRef<HTMLInputElement>(null);

  const addOnEnter = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) addPreset();
  };

  const addPreset = () => {
    if (!name.trim()) {
      toast.error(t('common.preset.nameRequired'));
      nameRef.current?.focus();
      return;
    }
    onAddPreset(name, description, settings);
    setName('');
    setDescription('');
    toast.success(t('common.preset.added'));
  };

  return (
    <PresetDialog
      {...props}
      t={t}
      title={t('common.preset.managePresets')}
      onSelect={(preset) => {
        onSelect(preset);
        toast.success(t('common.preset.loaded').replace('{name}', preset.name));
      }}
      renderPreset={(preset) => (
        <>
          <span className="flex items-baseline gap-2">
            <span className="truncate font-medium" title={preset.name}>
              {preset.name}
            </span>
            <span className="shrink-0 text-xs text-muted">
              {formatDate(preset.createdAt, locale, DAY_WITH_MONTH_NAME)}
            </span>
          </span>
          {preset.description && (
            <span
              className="block truncate text-xs text-muted"
              title={preset.description}
            >
              {preset.description}
            </span>
          )}
          <span className="mt-1 flex flex-wrap gap-1">
            {getSteps(preset.settings).map((step) => (
              <Badge key={step}>{step}</Badge>
            ))}
            <Badge tone="info">{preset.settings.exportFormat.toUpperCase()}</Badge>
          </span>
        </>
      )}
    >
      <Notice tone="info">{t('common.preset.privacyNotice')}</Notice>
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">
          {t('common.preset.saveCurrentSettings')}
        </h3>
        <Input
          ref={nameRef}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={addOnEnter}
          placeholder={t('common.preset.namePlaceholder')}
          aria-label={t('common.preset.namePlaceholder')}
        />
        <Input
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          onKeyDown={addOnEnter}
          placeholder={t('common.preset.descriptionPlaceholder')}
          aria-label={t('common.preset.descriptionPlaceholder')}
        />
        <Button variant="primary" icon={Plus} onClick={addPreset}>
          {t('common.preset.savePreset')}
        </Button>
      </section>
    </PresetDialog>
  );
}
