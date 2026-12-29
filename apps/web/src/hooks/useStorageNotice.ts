import { useEffect, useEffectEvent } from 'react';
import { toast } from 'sonner';
import { onStorageProblem, type StorageProblem } from '@/lib/safeStorage';
import { useI18n } from './useI18nHooks';

/** Longer than the usual 4 seconds: the text has two or three sentences */
const NOTICE_MS = 10_000;

const NOTICES: Record<StorageProblem, string> = {
  notSaved: 'common.changeNotSaved',
  kept: 'common.storedDataKept',
  tooLarge: 'common.inputNotSaved',
};

/** Tells the user, once per visit, that a change is lost after a reload. */
export function useStorageNotice() {
  const { t } = useI18n();
  const show = useEffectEvent((problem: StorageProblem) => {
    toast(t(NOTICES[problem]), {
      id: `storage-${problem}`,
      duration: NOTICE_MS,
    });
  });
  useEffect(() => onStorageProblem((problem) => show(problem)), []);
}
