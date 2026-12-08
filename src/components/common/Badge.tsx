import React from 'react';
import { cn } from '@/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'forest' | 'sage' | 'gold' | 'charcoal' | 'outline' | 'emerald' | 'amber';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  className,
  variant = 'sage',
  size = 'md',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center font-medium rounded-full border transition-colors select-none';

  const variants = {
    forest: 'bg-forest-100 text-forest-800 border-forest-200',
    sage: 'bg-sage-100 text-forest-900 border-sage-300',
    gold: 'bg-gold-100 text-gold-700 border-gold-200',
    charcoal: 'bg-charcoal-100 text-charcoal-800 border-charcoal-200',
    outline: 'bg-transparent text-charcoal-700 border-charcoal-300',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  };

  return (
    <span
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </span>
  );
};
