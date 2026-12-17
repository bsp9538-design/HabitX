import type { HabitIconId } from '../types/habitx.ts';

export const HABIT_ICON_META: Record<
  HabitIconId,
  { label: string; color: string; bgTint: string }
> = {
  sparkles: {
    label: 'Mindful',
    color: '#00E599',
    bgTint: 'rgba(0, 229, 153, 0.14)',
  },
  droplets: {
    label: 'Hydration',
    color: '#3B82F6',
    bgTint: 'rgba(59, 130, 246, 0.15)',
  },
  dumbbell: {
    label: 'Fitness',
    color: '#FF9F1C',
    bgTint: 'rgba(255, 159, 28, 0.15)',
  },
  book: {
    label: 'Reading',
    color: '#A855F7',
    bgTint: 'rgba(168, 85, 247, 0.15)',
  },
  moon: {
    label: 'Sleep',
    color: '#6366F1',
    bgTint: 'rgba(99, 102, 241, 0.15)',
  },
  code: {
    label: 'Build',
    color: '#10B981',
    bgTint: 'rgba(16, 185, 129, 0.15)',
  },
  flame: {
    label: 'Focus',
    color: '#FF4F00',
    bgTint: 'rgba(255, 79, 0, 0.15)',
  },
  target: {
    label: 'Goal',
    color: '#EC4899',
    bgTint: 'rgba(236, 72, 153, 0.15)',
  },
  heart: {
    label: 'Health',
    color: '#F43F5E',
    bgTint: 'rgba(244, 63, 94, 0.15)',
  },
};
