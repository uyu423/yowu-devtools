/**
 * Domain Preset Modal - 도메인 프리셋 관리 모달
 */

import { useState } from 'react';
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

export const DomainPresetModal = ({
  onSelect,
  onAddPreset,
  targetSide,
  ...props
}: DomainPresetModalProps) => {
  const { t } = useI18n();
  const [newTitle, setNewTitle] = useState('');
  const [newDomain, setNewDomain] = useState('');

  const handleAddPreset = () => {
    if (!newTitle.trim() || !newDomain.trim()) {
      toast.error(t('tool.apiDiff.preset.fillBothFields'));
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
      title={`${t('tool.apiDiff.preset.title')} - Domain ${targetSide}`}
      onSelect={(preset) => {
        onSelect(preset.domain);
        toast.success(t('tool.apiDiff.preset.selected'));
      }}
      renderPreset={(preset) => (
        <>
          <span className="block truncate font-medium">{preset.title}</span>
          <span className="block truncate font-mono text-xs text-muted">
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
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={t('tool.apiDiff.preset.titlePlaceholder')}
            aria-label={t('tool.apiDiff.preset.titlePlaceholder')}
          />
          <Input
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddPreset()}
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
};

export default DomainPresetModal;
