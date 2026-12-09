import React from 'react';

interface SmoothAccordionPanelProps {
  id: string;
  labelledBy?: string;
  isOpen: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * GPU-friendly slow, smooth accordion expand/collapse panel using CSS Grid
 * row interpolation (0fr -> 1fr) + subtle vertical settle and opacity fade.
 */
export function SmoothAccordionPanel({
  id,
  labelledBy,
  isOpen,
  children,
  className = '',
}: SmoothAccordionPanelProps) {
  return (
    <div
      id={id}
      role="region"
      aria-labelledby={labelledBy}
      aria-hidden={!isOpen}
      className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
      }`}
    >
      <div className="overflow-hidden">
        <div
          className={`transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isOpen ? 'translate-y-0' : '-translate-y-1.5'
          } ${className}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
