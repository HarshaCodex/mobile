/**
 * Wire contract with the Worker. Mirrors api/src/types.ts — keep in sync.
 */

export type ListStatus = 'CREATED' | 'PENDING' | 'COMPLETED';

export interface CatalogItem {
  id: number;
  name: string;
  category: string;
  imageUrl: string | null;
  emoji: string | null;
}

export interface ListItem {
  id: string;
  catalogItemId: number | null;
  name: string;
  imageUrl: string | null;
  emoji: string | null;
  quantity: number;
  unit: string;
  checked: boolean;
  position: number;
}

export interface GroceryList {
  id: string;
  title: string;
  status: ListStatus;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  purgeAfter: string | null;
  items: ListItem[];
  itemCount: number;
  checkedCount: number;
}

export const STATUS_LABEL: Record<ListStatus, string> = {
  CREATED: 'Draft',
  PENDING: 'Shopping',
  COMPLETED: 'Done',
};
