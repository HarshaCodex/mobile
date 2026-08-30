import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { GroceryList, ListStatus } from './types';
import { cancelReminders, notifyListCreated, scheduleReminders } from '../lib/notifications';

export const keys = {
  lists: ['lists'] as const,
  list: (id: string) => ['list', id] as const,
  search: (q: string) => ['catalog', 'search', q] as const,
  popular: ['catalog', 'popular'] as const,
};

export function useLists() {
  return useQuery({ queryKey: keys.lists, queryFn: api.listLists });
}

export function useList(id: string) {
  return useQuery({ queryKey: keys.list(id), queryFn: () => api.getList(id), enabled: !!id });
}

export function useCatalogSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: keys.search(q),
    queryFn: () => api.searchCatalog(q),
    enabled: q.length >= 2,
    // Redis already fronts this server-side; caching locally too means
    // backspacing through a query never re-hits the network.
    staleTime: 5 * 60_000,
  });
}

export function usePopularItems() {
  return useQuery({
    queryKey: keys.popular,
    queryFn: api.popularCatalog,
    staleTime: 30 * 60_000,
  });
}

export function useCreateList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { title?: string }) => api.createList(input),
    onSuccess: async (list) => {
      qc.invalidateQueries({ queryKey: keys.lists });
      qc.setQueryData(keys.list(list.id), list);
      // Requirement: notify on creation. Failure here must not fail the create.
      await notifyListCreated(list.id, list.title, list.itemCount).catch(() => {});
    },
  });
}

export function useUpdateList(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: { title?: string; status?: ListStatus }) => api.updateList(listId, patch),
    onSuccess: async (list) => {
      qc.setQueryData(keys.list(listId), list);
      qc.invalidateQueries({ queryKey: keys.lists });

      // Reminders track the list's lifecycle: armed while shopping is open,
      // cleared the moment it is done so a finished list never nags.
      if (list.status === 'PENDING') {
        await scheduleReminders(list.id, list.title).catch(() => {});
      } else if (list.status === 'COMPLETED') {
        await cancelReminders(list.id).catch(() => {});
      }
    },
  });
}

export function useDeleteList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (listId: string) => api.deleteList(listId),
    onSuccess: async (_void, listId) => {
      await cancelReminders(listId).catch(() => {});
      qc.removeQueries({ queryKey: keys.list(listId) });
      qc.invalidateQueries({ queryKey: keys.lists });
    },
  });
}

export function useAddItem(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (item: Parameters<typeof api.addItem>[1]) => api.addItem(listId, item),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.list(listId) });
      qc.invalidateQueries({ queryKey: keys.lists });
    },
  });
}

export function useToggleItem(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, checked }: { itemId: string; checked: boolean }) =>
      api.updateItem(listId, itemId, { checked }),

    // Checking things off is the one interaction that happens while standing in
    // an aisle on bad signal, so it updates the UI before the request lands.
    onMutate: async ({ itemId, checked }) => {
      await qc.cancelQueries({ queryKey: keys.list(listId) });
      const previous = qc.getQueryData<GroceryList>(keys.list(listId));
      if (previous) {
        const items = previous.items.map((i) => (i.id === itemId ? { ...i, checked } : i));
        qc.setQueryData<GroceryList>(keys.list(listId), {
          ...previous,
          items,
          checkedCount: items.filter((i) => i.checked).length,
        });
      }
      return { previous };
    },

    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(keys.list(listId), ctx.previous);
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.list(listId) });
      qc.invalidateQueries({ queryKey: keys.lists });
    },
  });
}

export function useRemoveItem(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => api.removeItem(listId, itemId),
    onMutate: async (itemId) => {
      await qc.cancelQueries({ queryKey: keys.list(listId) });
      const previous = qc.getQueryData<GroceryList>(keys.list(listId));
      if (previous) {
        const items = previous.items.filter((i) => i.id !== itemId);
        qc.setQueryData<GroceryList>(keys.list(listId), {
          ...previous,
          items,
          itemCount: items.length,
          checkedCount: items.filter((i) => i.checked).length,
        });
      }
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(keys.list(listId), ctx.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.list(listId) });
      qc.invalidateQueries({ queryKey: keys.lists });
    },
  });
}
