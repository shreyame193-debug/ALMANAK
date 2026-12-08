import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCondition(condition: string): { label: string; color: string } {
  switch (condition.toLowerCase()) {
    case 'new':
      return { label: 'Brand New', color: 'bg-gold-100 text-gold-700 border-gold-200' };
    case 'like_new':
      return { label: 'Like New', color: 'bg-sage-100 text-forest-700 border-sage-200' };
    case 'very_good':
      return { label: 'Very Good', color: 'bg-forest-100 text-forest-800 border-forest-200' };
    case 'good':
      return { label: 'Good', color: 'bg-sage-200 text-charcoal-700 border-sage-300' };
    case 'fair':
      return { label: 'Fair Condition', color: 'bg-ivory-300 text-charcoal-600 border-ivory-400' };
    case 'poor':
      return { label: 'Well Used', color: 'bg-burgundy-100 text-burgundy-600 border-burgundy-200' };
    default:
      return { label: condition, color: 'bg-charcoal-100 text-charcoal-700 border-charcoal-200' };
  }
}

export function formatExchangeType(type: string): { label: string; badgeClass: string } {
  switch (type.toLowerCase()) {
    case 'exchange':
      return { label: 'Exchange (Book for Book)', badgeClass: 'bg-forest-800 text-ivory-100' };
    case 'borrow':
      return { label: 'Temporary Borrow', badgeClass: 'bg-gold-500 text-ivory-50' };
    case 'giveaway':
      return { label: 'Free Giveaway', badgeClass: 'bg-burgundy-600 text-ivory-50' };
    default:
      return { label: type, badgeClass: 'bg-charcoal-600 text-ivory-100' };
  }
}

export function getCategoryBadgeColor(category: string): string {
  const map: Record<string, string> = {
    'Computer Science': 'bg-forest-100 text-forest-700 border-forest-200',
    'Engineering': 'bg-charcoal-100 text-charcoal-700 border-charcoal-200',
    'Mathematics': 'bg-gold-50 text-gold-700 border-gold-200',
    'Science': 'bg-sage-100 text-forest-700 border-sage-200',
    'Fiction': 'bg-burgundy-50 text-burgundy-600 border-burgundy-200',
    'Non-fiction': 'bg-gold-100 text-gold-600 border-gold-200',
    'Literature': 'bg-burgundy-100 text-burgundy-600 border-burgundy-200',
    'Competitive Exams': 'bg-forest-200 text-forest-800 border-forest-300',
    'Self Help': 'bg-sage-200 text-charcoal-700 border-sage-300',
    'Management': 'bg-charcoal-100 text-charcoal-600 border-charcoal-200',
    'Arts': 'bg-gold-100 text-gold-700 border-gold-200',
    'Other': 'bg-ivory-200 text-charcoal-500 border-ivory-300',
  };
  return map[category] || 'bg-sage-100 text-forest-800 border-sage-200';
}
