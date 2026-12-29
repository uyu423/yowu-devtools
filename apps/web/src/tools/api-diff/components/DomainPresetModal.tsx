import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  PresetDialog,
  type PresetDialogProps,
} from '@/components/common/PresetDialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import type { DomainPreset } from '../types';

interface DomainPresetModalProps
  extends Omit<
    PresetDialogProps<DomainPreset>,
    'title' | 'children' | 'renderPreset' | 'onSelect' | 't'
  > {
  onSelect: (domain: string) => void;
  onAddPreset: (title: string, domain: string) => void;
  targetSide: 'A' | 'B';
}

/** Saved domains, to fill in one of the two */
export function DomainPresetModal({
  onSelect,
  onAddPreset,
  targetSide,
  ...props
}: DomainPresetModalProps) {
  const { t } = useI18n();
  const [newTitle, setNewTitle] = useState('');
  const [newDomain, setNewDomain] = useState('');

  const titleRef = useRef<HTMLInputElement>(null);
  const domainRef = useRef<HTMLInputElement>(null);

  const addOnEnter = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      handleAddPreset();
    }
  };

  const handleAddPreset = () => {
    if (!newTitle.trim() || !newDomain.trim()) {
      toast.error(t('tool.apiDiff.preset.fillBothFields'));
      (newTitle.trim() ? domainRef : titleRef).current?.focus();
      return;
    }
    onAddPreset(newTitle, newDomain);
    setNewTitle('');
    setNewDomain('');
    toast.success(t('common.preset.added'));
  };

  return (
    <PresetDialog
      {...props}
      t={t}
      title={`${t('tool.apiDiff.preset.title')} - ${t(`tool.apiDiff.domain${targetSide}`)}`}
      onSelect={(preset) => {
        onSelect(preset.domain);
        toast.success(t('tool.apiDiff.preset.selected'));
      }}
      renderPreset={(preset) => (
        <>
          <span className="block truncate font-medium" title={preset.title}>
            {preset.title}
          </span>
          <span
            className="block truncate font-mono text-xs text-muted"
            title={preset.domain}
          >
            {preset.domain}
          </span>
        </>
      )}
    >
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">
          {t('tool.apiDiff.preset.addNew')}
        </h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            ref={titleRef}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={addOnEnter}
            placeholder={t('tool.apiDiff.preset.titlePlaceholder')}
            aria-label={t('tool.apiDiff.preset.titlePlaceholder')}
          />
          <Input
            ref={domainRef}
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            onKeyDown={addOnEnter}
            isCode
            trimsPaste
            inputMode="url"
            placeholder={t('tool.apiDiff.preset.domainPlaceholder')}
            aria-label={t(`tool.apiDiff.domain${targetSide}`)}
            className="font-mono"
          />
          <Button
            variant="primary"
            icon={Plus}
            onClick={handleAddPreset}
            className="shrink-0"
          >
            {t('tool.apiDiff.preset.add')}
          </Button>
        </div>
      </section>
    </PresetDialog>
  );
}
