import { useMemo } from 'react';
import { LargeTextView } from '@/components/common/LargeTextView';
import { indexTextLines } from '@/lib/jsonLines';

interface PlainTextProps {
  text: string;
  /** Name for screen readers */
  label: string;
}

/** Unformatted text of any size. Fills its parent, which must have a height. */
export function PlainText({ text, label }: PlainTextProps) {
  const lines = useMemo(() => indexTextLines(text), [text]);
  return (
    <LargeTextView
      text={text}
      lines={lines}
      label={label}
      className="h-full p-3"
    />
  );
}
