import React from 'react';
import { Link } from 'react-router-dom';
import {
  Laptop, Cpu, Atom, Calculator, BookMarked, Compass,
  Feather, GraduationCap, Sparkles, Briefcase, Palette, Library,
  ArrowUpRight
} from 'lucide-react';

export interface CategoryCardProps {
  name: string;
  count?: number;
  description?: string;
}

export const getCategoryIcon = (categoryName: string) => {
  switch (categoryName.toLowerCase()) {
    case 'computer science': return <Laptop className="w-5 h-5 text-forest-700" />;
    case 'engineering': return <Cpu className="w-5 h-5 text-forest-700" />;
    case 'science': return <Atom className="w-5 h-5 text-forest-700" />;
    case 'mathematics': return <Calculator className="w-5 h-5 text-forest-700" />;
    case 'fiction': return <BookMarked className="w-5 h-5 text-burgundy-500" />;
    case 'non-fiction': return <Compass className="w-5 h-5 text-forest-700" />;
    case 'literature': return <Feather className="w-5 h-5 text-burgundy-500" />;
    case 'competitive exams': return <GraduationCap className="w-5 h-5 text-forest-700" />;
    case 'self help': return <Sparkles className="w-5 h-5 text-gold-500" />;
    case 'management': return <Briefcase className="w-5 h-5 text-forest-700" />;
    case 'arts': return <Palette className="w-5 h-5 text-gold-500" />;
    default: return <Library className="w-5 h-5 text-forest-700" />;
  }
};

export const CategoryCard: React.FC<CategoryCardProps> = ({ name, count, description }) => {
  const icon = getCategoryIcon(name);

  return (
    <Link
      to={`/explore?category=${encodeURIComponent(name)}`}
      className="group relative bg-white p-5 rounded-2xl border border-sage-200/80 shadow-xs hover:border-gold-400/40 hover:shadow-warm transition-all duration-300 flex flex-col justify-between text-left"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="w-11 h-11 rounded-xl bg-sage-100 border border-sage-200 flex items-center justify-center group-hover:bg-forest-800 transition-colors">
          <span className="transition-colors group-hover:[&>svg]:text-gold-400">
            {icon}
          </span>
        </div>
        <div className="w-7 h-7 rounded-full bg-ivory-100 flex items-center justify-center text-charcoal-300 group-hover:text-forest-700 group-hover:bg-sage-100 transition-colors">
          <ArrowUpRight className="w-4 h-4" />
        </div>
      </div>

      <div>
        <h4 className="font-display font-bold text-lg text-charcoal-800 group-hover:text-forest-700 transition-colors">
          {name}
        </h4>
        {description && (
          <p className="text-xs text-charcoal-400 mt-1 line-clamp-1 font-sans">
            {description}
          </p>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-sage-200/70 flex items-center justify-between text-[11px] text-charcoal-400 font-sans">
        <span>{count !== undefined ? `${count} books available` : 'Browse collection'}</span>
        <span className="font-semibold text-forest-700 group-hover:underline">Explore &rarr;</span>
      </div>
    </Link>
  );
};
