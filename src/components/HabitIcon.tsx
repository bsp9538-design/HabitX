import {
  Sparkles,
  Droplets,
  Dumbbell,
  BookOpen,
  Moon,
  Code2,
  Flame,
  Target,
  Heart,
} from 'lucide-react';
import type { HabitIconId } from '../types/habitx';

interface HabitIconProps {
  id: HabitIconId;
  size?: number;
  className?: string;
}

export function HabitIcon({ id, size = 18, className = '' }: HabitIconProps) {
  switch (id) {
    case 'droplets':
      return <Droplets size={size} className={className} />;
    case 'dumbbell':
      return <Dumbbell size={size} className={className} />;
    case 'book':
      return <BookOpen size={size} className={className} />;
    case 'moon':
      return <Moon size={size} className={className} />;
    case 'code':
      return <Code2 size={size} className={className} />;
    case 'flame':
      return <Flame size={size} className={className} />;
    case 'target':
      return <Target size={size} className={className} />;
    case 'heart':
      return <Heart size={size} className={className} />;
    case 'sparkles':
    default:
      return <Sparkles size={size} className={className} />;
  }
}
