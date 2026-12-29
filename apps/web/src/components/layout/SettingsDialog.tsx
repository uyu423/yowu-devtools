import { Database, Download, Laptop, Moon, Sun } from 'lucide-react';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import { useAppInstall } from '@/hooks/usePWA';
import { useTheme } from '@/hooks/useThemeHooks';
import { TOOL_ORDERS, type ToolOrder } from '@/hooks/useToolOrder';

const ORDER_LABELS = {
  added: 'sidebar.sortAdded',
  alphabetical: 'sidebar.sortAlphabetical',
  newest: 'sidebar.sortNewest',
};
const ICON = 'size-4 shrink-0';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  toolOrder: ToolOrder;
  onToolOrderChange: (order: ToolOrder) => void;
  onOpenStorage: () => void;
}

/** All settings of the app. The collapsed sidebar has no other place for them. */
export function SettingsDialog({
  isOpen,
  onClose,
  toolOrder,
  onToolOrderChange,
  onOpenStorage,
}: SettingsDialogProps) {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const { canInstall, install } = useAppInstall();

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={t('sidebar.settings')}>
      <div className="space-y-4">
        <Field label={t('sidebar.language')}>
          <LanguageSelector direction="down" />
        </Field>
        <div className="space-y-1">
          <p className="text-sm font-medium">{t('sidebar.theme')}</p>
          <SegmentedControl
            label={t('sidebar.theme')}
            value={theme}
            onChange={setTheme}
            options={[
              {
                value: 'light',
                label: t('sidebar.lightMode'),
                icon: <Sun aria-hidden className={ICON} />,
              },
              {
                value: 'system',
                label: t('sidebar.systemMode'),
                icon: <Laptop aria-hidden className={ICON} />,
              },
              {
                value: 'dark',
                label: t('sidebar.darkMode'),
                icon: <Moon aria-hidden className={ICON} />,
              },
            ]}
          />
        </div>
        <Field label={t('sidebar.toolOrder')}>
          <Select
            size="md"
            // The dialog ends a little below it and would cut off the list
            direction="up"
            className="w-full"
            value={toolOrder}
            onChange={onToolOrderChange}
            options={TOOL_ORDERS.map((value) => ({
              value,
              label: t(ORDER_LABELS[value]),
            }))}
          />
        </Field>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button icon={Database} onClick={onOpenStorage}>
            {t('sidebar.storageManager')}
          </Button>
          {canInstall && (
            <Button
              icon={Download}
              onClick={() => {
                onClose();
                void install();
              }}
            >
              {t('pwa.installApp')}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
