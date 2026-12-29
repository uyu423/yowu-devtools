/**
 * CollapsibleSection - Part of the request that can be closed
 */

import React from 'react';
import { Disclosure } from '@/components/ui/Disclosure';

interface CollapsibleSectionProps {
  title: string;
  count?: number;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  count,
  ...props
}) => (
  <Disclosure
    {...props}
    headingLevel={2}
    summary={
      count !== undefined && (
        <span className="font-normal text-muted">({count})</span>
      )
    }
    className="mt-3 mr-3"
  />
);

export default CollapsibleSection;
