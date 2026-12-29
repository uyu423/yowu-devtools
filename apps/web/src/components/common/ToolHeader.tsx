import React from 'react';
import { Share2, RotateCcw } from 'lucide-react';
import { useI18n } from '@/hooks/useI18nHooks';
import { BetaBadge } from '@/components/ui/BetaBadge';

interface ToolHeaderProps {
  title: string;
  description: string;
  onReset?: () => void;
  onShare?: () => void;
  beta?: boolean;
  /** The tool is not there yet: keeps the place of its two buttons free */
  isLoading?: boolean;
}

export const ToolHeader: React.FC<ToolHeaderProps> = ({ title, description, onReset, onShare, beta, isLoading }) => {
  const { t } = useI18n();
  
  return (
    <div className="mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">
      <div className="flex justify-between items-start gap-3">
        <div className="min-w-0 break-words">
          <div className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <h1>{title}</h1>
            {beta && <BetaBadge showTooltip />}
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
        </div>
        <div className="flex space-x-2">
          {/* Two buttons of 2.25rem and the space between them */}
          {isLoading && <div className="h-9 w-20" />}
          {onShare && (
            <button 
              onClick={onShare}
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-md transition-colors"
              title={t('common.shareState')}
            >
              <Share2 className="w-5 h-5" />
            </button>
          )}
          {onReset && (
            <button 
              onClick={onReset}
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors"
              title={t('common.resetTool')}
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
