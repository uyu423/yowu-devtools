import { Laptop, Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { useTheme } from '@/hooks/useThemeHooks';
import { cn } from '@/lib/utils';

const THEMES = [
  { value: 'light', labelKey: 'sidebar.lightMode', icon: Sun },
  { value: 'system', labelKey: 'sidebar.systemMode', icon: Laptop },
  { value: 'dark', labelKey: 'sidebar.darkMode', icon: Moon },
] as const;

export function ThemeSwitch() {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  return (
    <div role="group" aria-label={t('sidebar.theme')} className="flex gap-1">
      {THEMES.map(({ value, labelKey, icon }) => (
        <IconButton
          key={value}
          icon={icon}
          label={t(labelKey)}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          className={cn(theme === value && 'border-accent bg-surface-selected text-link')}
        />
      ))}
    </div>
  );
}
