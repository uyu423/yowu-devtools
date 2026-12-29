import type { ReactNode } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import type { ControlSize } from '@/components/ui/controlStyles';
import { useI18n } from '@/hooks/useI18nHooks';
import { downloadFile } from '@/lib/download';

interface FileDownloadProps {
  content: string;
  fileName?: string;
  mimeType?: string;
  /** For layout only */
  className?: string;
  size?: ControlSize;
  disabled?: boolean;
  /** Text of the button. Default: "Download". */
  children?: ReactNode;
}

/** Button that saves a text as a file */
export function FileDownload({
  content,
  fileName = 'download.txt',
  mimeType = 'text/plain',
  className,
  size,
  disabled = false,
  children,
}: FileDownloadProps) {
  const { t } = useI18n();

  const handleDownload = () => {
    try {
      downloadFile(content, fileName, mimeType);
      toast.success(t('common.fileDownloadSuccess'));
    } catch (error) {
      console.error('Error downloading file:', error);
      toast.error(t('common.fileDownloadFailed'));
    }
  };

  return (
    <Button
      icon={Download}
      size={size}
      onClick={handleDownload}
      disabled={disabled || !content}
      className={className}
    >
      {children ?? t('common.download')}
    </Button>
  );
}
