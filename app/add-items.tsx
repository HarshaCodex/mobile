import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAddItem, useCatalogSearch, usePopularItems } from '../src/api/hooks';
import type { CatalogItem } from '../src/api/types';
import { ItemThumb } from '../src/components/ItemThumb';
import { useDebounced } from '../src/lib/useDebounced';
import { radius, spacing, useTheme } from '../src/theme';

export default function AddItemsScreen() {
  const { listId } = useLocalSearchParams<{ listId: string }>();
  const t = useTheme();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounced(query);
  const [added, setAdded] = useState<Set<string>>(new Set());

  const searching = debouncedQuery.trim().length >= 2;
  const search = useCatalogSearch(debouncedQuery);
  const popular = usePopularItems();
  const addItem = useAddItem(listId);

  const results = searching ? (search.data ?? []) : (popular.data ?? []);
  const isLoading = searching ? search.isLoading : popular.isLoading;

  // Typing something the catalog does not know about is normal — every store
  // has an item nobody seeded. Offer it as a free-text add rather than a dead end.
  const customName = query.trim();
  const showCustom =
    customName.length > 0 &&
    !results.some((r) => r.name.toLowerCase() === customName.toLowerCase());

  const markAdded = (key: string) => {
    setAdded((prev) => new Set(prev).add(key));
  };

  const addCatalogItem = async (item: CatalogItem) => {
    markAdded(`c:${item.id}`);
    await addItem
      .mutateAsync({
        catalogItemId: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        emoji: item.emoji,
      })
      .catch(() => {
        setAdded((prev) => {
          const next = new Set(prev);
          next.delete(`c:${item.id}`);
          return next;
        });
      });
  };

  const addCustomItem = async () => {
    const name = customName;
    if (!name) return;
    markAdded(`x:${name.toLowerCase()}`);
    setQuery('');
    Keyboard.dismiss();
    await addItem.mutateAsync({ name }).catch(() => {});
  };

  const header = useMemo(
    () =>
      !searching ? (
        <Text style={[styles.sectionLabel, { color: t.textMuted }]}>Popular items</Text>
      ) : null,
    [searching, t.textMuted],
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={[styles.searchWrap, { backgroundColor: t.surface, borderBottomColor: t.border }]}>
        <View style={[styles.searchBox, { backgroundColor: t.surfaceAlt }]}>
          <Text style={{ fontSize: 15 }}>🔍</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search groceries…"
            placeholderTextColor={t.textFaint}
            style={[styles.input, { color: t.text }]}
            autoFocus
            autoCorrect={false}
            returnKeyType="done"
            clearButtonMode="while-editing"
          />
          {searching && search.isFetching && <ActivityIndicator size="small" color={t.textMuted} />}
        </View>
      </View>

      <FlatList
        data={results}
        keyExtractor={(i) => String(i.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator style={{ marginTop: spacing.xl }} color={t.green} />
          ) : null
        }
        ListFooterComponent={
          showCustom ? (
            <Pressable
              onPress={addCustomItem}
              style={({ pressed }) => [
                styles.row,
                styles.customRow,
                {
                  backgroundColor: t.surface,
                  borderColor: t.green,
                  opacity: pressed ? 0.7 : 1,
                  marginTop: results.length > 0 ? spacing.md : 0,
                },
              ]}
            >
              <View style={[styles.customIcon, { backgroundColor: t.greenSoft }]}>
                <Text style={{ fontSize: 20 }}>✏️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
                  Add “{customName}”
                </Text>
                <Text style={[styles.category, { color: t.textMuted }]}>Custom item</Text>
              </View>
            </Pressable>
          ) : null
        }
        renderItem={({ item }) => {
          const isAdded = added.has(`c:${item.id}`);
          return (
            <Pressable
              onPress={() => addCatalogItem(item)}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: t.surface, borderColor: t.border, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <ItemThumb imageUrl={item.imageUrl} emoji={item.emoji} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.category, { color: t.textMuted }]}>{item.category}</Text>
              </View>
              <View
                style={[
                  styles.addBtn,
                  isAdded
                    ? { backgroundColor: t.green, borderColor: t.green }
                    : { borderColor: t.border },
                ]}
              >
                <Text style={{ color: isAdded ? '#fff' : t.textMuted, fontWeight: '800' }}>
                  {isAdded ? '✓' : '+'}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: { padding: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: radius.md,
  },
  input: { flex: 1, fontSize: 16 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  customRow: { borderStyle: 'dashed' },
  customIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 15, fontWeight: '600' },
  category: { fontSize: 12, marginTop: 2, textTransform: 'capitalize' },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
