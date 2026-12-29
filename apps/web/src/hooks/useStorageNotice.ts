import { useEffect, useEffectEvent } from 'react';
import { toast } from 'sonner';
import { onStorageProblem, type StorageProblem } from '@/lib/safeStorage';
import { useI18n } from './useI18nHooks';

/** Longer than the usual 4 seconds: the text has two or three sentences */
const NOTICE_MS = 10_000;

/** Tells the user, once per visit, that a change is lost after a reload. */
export function useStorageNotice() {
  const { t } = useI18n();
  const show = useEffectEvent((problem: StorageProblem) => {
    toast(
      t(problem === 'kept' ? 'common.storedDataKept' : 'common.changeNotSaved'),
      { id: `storage-${problem}`, duration: NOTICE_MS }
    );
  });
  useEffect(() => onStorageProblem((problem) => show(problem)), []);
}
