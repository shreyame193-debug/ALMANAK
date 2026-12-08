import React from 'react';
import { BookOpen } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/utils';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-8 text-center bg-white/70 rounded-2xl border border-dashed border-sage-300 max-w-md mx-auto my-6',
        className
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-forest-50 border border-forest-100 flex items-center justify-center text-forest-800 mb-4 shadow-sm">
        {icon || <BookOpen className="w-7 h-7" />}
      </div>
      <h3 className="text-lg font-semibold text-charcoal-900 mb-1">{title}</h3>
      <p className="text-sm text-charcoal-500 mb-5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
