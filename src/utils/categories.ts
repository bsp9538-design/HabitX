import type { CategoryId } from '../types/habitx.ts';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  bgSoft: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  { id: 'mindfulness', label: 'Mindfulness', color: '#8B5CF6', bgSoft: 'rgba(139, 92, 246, 0.12)' },
  { id: 'coding', label: 'Coding', color: '#4F46E5', bgSoft: 'rgba(79, 70, 229, 0.12)' },
  { id: 'fitness', label: 'Fitness', color: '#F43F5E', bgSoft: 'rgba(244, 63, 94, 0.12)' },
  { id: 'health', label: 'Health', color: '#0EA5E9', bgSoft: 'rgba(14, 165, 233, 0.12)' },
  { id: 'study', label: 'Study', color: '#10B981', bgSoft: 'rgba(16, 185, 129, 0.12)' },
  { id: 'reading', label: 'Reading', color: '#D97706', bgSoft: 'rgba(245, 158, 11, 0.13)' },
  { id: 'work', label: 'Work', color: '#2563EB', bgSoft: 'rgba(37, 99, 235, 0.12)' },
  { id: 'personal', label: 'Personal', color: '#64748B', bgSoft: 'rgba(100, 116, 139, 0.12)' },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORY_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);
