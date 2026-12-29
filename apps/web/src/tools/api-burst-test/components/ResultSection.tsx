import type { ReactNode } from 'react';
import { OptionLabel } from '@/components/ui/OptionLabel';

interface ResultSectionProps {
  title: string;
  /** Explanation behind a help button next to the heading */
  help?: string;
  children: ReactNode;
}

/** Part of the result. A divider separates it from the one before. */
export function ResultSection({ title, help, children }: ResultSectionProps) {
  const heading = <h3 className="text-sm font-semibold">{title}</h3>;
  return (
    <section className="space-y-2 border-t border-line pt-4 first:border-t-0 first:pt-0">
      {help ? <OptionLabel tooltip={help}>{heading}</OptionLabel> : heading}
      {children}
    </section>
  );
}
