import { Genre } from '@/types';

export interface GenreThemeConfig {
  id: Genre;
  name: string;
  tagline: string;
  quote: string;
  vibe: string;
  iconName: string;
  palette: {
    primary: string; // main accent
    secondary: string; // surface / card tint
    background: string; // container background
    border: string; // border tint
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    glow: string;
  };
  sampleTitles: string[];
}

export const GENRE_THEMES: Record<string, GenreThemeConfig> = {
  academics: {
    id: 'academics',
    name: 'Academics & STEM',
    tagline: 'Oxford & VTU Curricula · High Scholars',
    quote: '“Knowledge is of two kinds. We know a subject ourselves, or we know where we can find information upon it.”',
    vibe: 'Classic Oxford library, dark walnut shelves, engineering lecture notes, and well-annotated textbook editions.',
    iconName: 'GraduationCap',
    palette: {
      primary: '#2C1810',
      secondary: '#EFE7DA',
      background: '#F5EEE4',
      border: '#D8C6AE',
      badgeBg: 'bg-[#EFE7DA] text-[#2C1810] border-[#CBB89D]',
      badgeText: 'text-[#2C1810]',
      badgeBorder: 'border-[#CBB89D]',
      glow: 'rgba(44, 24, 16, 0.15)',
    },
    sampleTitles: ['Operating System Concepts', 'GATE CS & IT Handbook', 'Database System Concepts', 'Discrete Mathematics'],
  },
  manga: {
    id: 'manga',
    name: 'Manga & Graphic Novels',
    tagline: 'Sumi Ink & Crimson · Japanese Serialized Art',
    quote: '“Words alone cannot contain a world; sometimes the ink must bleed into illustrations.”',
    vibe: 'Japanese bookstore alley, sumi ink brush strokes, crimson accents, tankōbon volumes, and dramatic panels.',
    iconName: 'Sparkles',
    palette: {
      primary: '#8B1E28', // Deep crimson ink
      secondary: '#F8EFEF', // Light blush paper
      background: '#FAF3F3',
      border: '#E4C1C5',
      badgeBg: 'bg-[#FBEBEB] text-[#8B1E28] border-[#E8BAC0]',
      badgeText: 'text-[#8B1E28]',
      badgeBorder: 'border-[#E8BAC0]',
      glow: 'rgba(139, 30, 40, 0.18)',
    },
    sampleTitles: ['Death Note: Black Edition', 'Fullmetal Alchemist: Fullmetal Edition', 'Monster (Naoki Urasawa)', 'Vagabond (VizBig)'],
  },
  fiction: {
    id: 'fiction',
    name: 'Fiction & Literature',
    tagline: 'Warm Fireside · Whimsical Worlds & Prose',
    quote: '“A reader lives a thousand lives before he dies. The man who never reads lives only one.”',
    vibe: 'Cozy leather armchair beside a crackling hearth, golden candlelight, warm amber tea, and romantic prose.',
    iconName: 'BookMarked',
    palette: {
      primary: '#5C3826', // Warm amber leather
      secondary: '#F5EBE1', // Warm honey cream
      background: '#FAF2EA',
      border: '#DEC8B4',
      badgeBg: 'bg-[#F3E7DC] text-[#5C3826] border-[#D9C1AA]',
      badgeText: 'text-[#5C3826]',
      badgeBorder: 'border-[#D9C1AA]',
      glow: 'rgba(92, 56, 38, 0.18)',
    },
    sampleTitles: ['The Secret History', 'Norwegian Wood', 'The Picture of Dorian Gray', 'To Kill a Mockingbird'],
  },
  mystery: {
    id: 'mystery',
    name: 'Mystery & Noir',
    tagline: 'Foggy Cobblestones · Midnight Deductions',
    quote: '“The world is full of obvious things which nobody by any chance ever observes.”',
    vibe: 'Rain on the library glass, brass magnifying lens, antique wax seals, pipe smoke, and enigmatic detective logs.',
    iconName: 'Compass',
    palette: {
      primary: '#1D2A3A', // Midnight slate noir
      secondary: '#E8ECF2', // Foggy grey-blue
      background: '#EFF2F7',
      border: '#BAC6D6',
      badgeBg: 'bg-[#E5EBF4] text-[#1D2A3A] border-[#B5C4D8]',
      badgeText: 'text-[#1D2A3A]',
      badgeBorder: 'border-[#B5C4D8]',
      glow: 'rgba(29, 42, 58, 0.22)',
    },
    sampleTitles: ['The Name of the Rose', 'The Hound of the Baskervilles', 'And Then There Were None', 'In Cold Blood'],
  },
};

export function getGenreTheme(genre?: string): GenreThemeConfig {
  if (!genre) return GENRE_THEMES['academics'];
  const normalized = genre.toLowerCase().trim();
  if (normalized.includes('manga') || normalized.includes('anime') || normalized.includes('comic')) {
    return GENRE_THEMES['manga'];
  }
  if (normalized.includes('mystery') || normalized.includes('thriller') || normalized.includes('crime') || normalized.includes('detective')) {
    return GENRE_THEMES['mystery'];
  }
  if (normalized.includes('fiction') || normalized.includes('novel') || normalized.includes('literature')) {
    return GENRE_THEMES['fiction'];
  }
  return GENRE_THEMES['academics'];
}
