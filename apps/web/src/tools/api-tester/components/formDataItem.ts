import type { FormDataItem } from '../types';

export const createFormDataItem = (
  type: FormDataItem['type']
): FormDataItem => ({
  id: crypto.randomUUID(),
  key: '',
  type,
  ...(type === 'text' && { textValue: '' }),
});
