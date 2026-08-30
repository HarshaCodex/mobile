import { ensureDeviceId } from '../lib/device';
import type { CatalogItem, GroceryList, ListItem, ListStatus } from './types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = true, ...rest } = init;

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...((rest.headers as Record<string, string>) ?? {}),
  };
  if (auth) headers['x-device-id'] = await ensureDeviceId(API_URL);

  const res = await fetch(`${API_URL}${path}`, { ...rest, headers });

  if (res.status === 204) return undefined as T;

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(body?.error ?? `request failed (${res.status})`, res.status);
  }

  return (await res.json()) as T;
}

export const api = {
  searchCatalog: (q: string) =>
    request<{ items: CatalogItem[] }>(`/v1/catalog/search?q=${encodeURIComponent(q)}`, {
      auth: false,
    }).then((r) => r.items),

  popularCatalog: () =>
    request<{ items: CatalogItem[] }>('/v1/catalog/popular', { auth: false }).then((r) => r.items),

  listLists: () => request<{ lists: GroceryList[] }>('/v1/lists').then((r) => r.lists),

  getList: (id: string) => request<GroceryList>(`/v1/lists/${id}`),

  createList: (input: { title?: string }) =>
    request<GroceryList>('/v1/lists', { method: 'POST', body: JSON.stringify(input) }),

  updateList: (id: string, patch: { title?: string; status?: ListStatus }) =>
    request<GroceryList>(`/v1/lists/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),

  deleteList: (id: string) => request<void>(`/v1/lists/${id}`, { method: 'DELETE' }),

  addItem: (
    listId: string,
    item: {
      catalogItemId?: number;
      name: string;
      imageUrl?: string | null;
      emoji?: string | null;
      quantity?: number;
      unit?: string;
    },
  ) =>
    request<ListItem>(`/v1/lists/${listId}/items`, {
      method: 'POST',
      body: JSON.stringify(item),
    }),

  updateItem: (
    listId: string,
    itemId: string,
    patch: { checked?: boolean; quantity?: number; unit?: string; position?: number },
  ) =>
    request<ListItem>(`/v1/lists/${listId}/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  removeItem: (listId: string, itemId: string) =>
    request<void>(`/v1/lists/${listId}/items/${itemId}`, { method: 'DELETE' }),
};
