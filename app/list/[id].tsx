import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useDeleteList,
  useList,
  useRemoveItem,
  useToggleItem,
  useUpdateList,
} from '../../src/api/hooks';
import type { ListItem, ListStatus } from '../../src/api/types';
import { ItemThumb } from '../../src/components/ItemThumb';
import { StatusPill } from '../../src/components/StatusPill';
import { formatQuantity, purgeNotice } from '../../src/lib/format';
import { radius, spacing, useTheme } from '../../src/theme';

/** The single forward action offered for each state, and where it leads. */
const NEXT_ACTION: Record<ListStatus, { label: string; next: ListStatus } | null> = {
  CREATED: { label: 'Start shopping', next: 'PENDING' },
  PENDING: { label: 'Mark complete', next: 'COMPLETED' },
  COMPLETED: { label: 'Reopen list', next: 'PENDING' },
};

export default function ListDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { data: list, isLoading, isError } = useList(id);
  const updateList = useUpdateList(id);
  const deleteList = useDeleteList();
  const toggleItem = useToggleItem(id);
  const removeItem = useRemoveItem(id);

  const confirmDeleteList = () => {
    Alert.alert('Delete this list?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteList.mutateAsync(id);
          router.back();
        },
      },
    ]);
  };

  const confirmRemoveItem = (item: ListItem) => {
    Alert.alert(`Remove ${item.name}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeItem.mutate(item.id) },
    ]);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={t.green} />
      </View>
    );
  }

  if (isError || !list) {
    return (
      <View style={styles.center}>
        <Text style={{ color: t.textMuted }}>This list is no longer available.</Text>
      </View>
    );
  }

  const action = NEXT_ACTION[list.status];
  const notice = purgeNotice(list.purgeAfter);
  const allChecked = list.itemCount > 0 && list.checkedCount === list.itemCount;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          title: list.title,
          headerRight: () => (
            <Pressable onPress={confirmDeleteList} hitSlop={12}>
              <Text style={{ color: t.red, fontWeight: '600' }}>Delete</Text>
            </Pressable>
          ),
        }}
      />

      <FlatList
        data={list.items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + 150,
          flexGrow: 1,
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <StatusPill status={list.status} />
              <Text style={[styles.progress, { color: t.textMuted }]}>
                {list.checkedCount}/{list.itemCount} picked up
              </Text>
            </View>
            {notice && <Text style={[styles.notice, { color: t.textFaint }]}>🕒 {notice}</Text>}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={{ fontSize: 40 }}>🛒</Text>
            <Text style={[styles.emptyTitle, { color: t.text }]}>Nothing here yet</Text>
            <Text style={[styles.emptyBody, { color: t.textMuted }]}>
              Search the catalog to add your first item.
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => toggleItem.mutate({ itemId: item.id, checked: !item.checked })}
            onLongPress={() => confirmRemoveItem(item)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: t.surface,
                borderColor: t.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <ItemThumb imageUrl={item.imageUrl} emoji={item.emoji} dimmed={item.checked} />

            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.itemName,
                  {
                    color: item.checked ? t.textFaint : t.text,
                    textDecorationLine: item.checked ? 'line-through' : 'none',
                  },
                ]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
              {formatQuantity(item.quantity, item.unit) && (
                <Text style={[styles.itemQty, { color: t.textMuted }]}>
                  {formatQuantity(item.quantity, item.unit)}
                </Text>
              )}
            </View>

            <View
              style={[
                styles.check,
                item.checked
                  ? { backgroundColor: t.green, borderColor: t.green }
                  : { borderColor: t.border },
              ]}
            >
              {item.checked && <Text style={styles.checkMark}>✓</Text>}
            </View>
          </Pressable>
        )}
      />

      <View
        style={[
          styles.footer,
          {
            backgroundColor: t.surface,
            borderTopColor: t.border,
            paddingBottom: insets.bottom + spacing.md,
          },
        ]}
      >
        <Pressable
          onPress={() => router.push({ pathname: '/add-items', params: { listId: id } })}
          style={({ pressed }) => [
            styles.secondaryBtn,
            { borderColor: t.border, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>+ Add items</Text>
        </Pressable>

        {action && (
          <Pressable
            onPress={() => updateList.mutate({ status: action.next })}
            disabled={updateList.isPending || (action.next === 'COMPLETED' && list.itemCount === 0)}
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                // A finished shop is the happy path, so completing turns green
                // once everything is ticked off.
                backgroundColor: allChecked || list.status !== 'PENDING' ? t.green : t.amber,
                opacity:
                  pressed || updateList.isPending
                    ? 0.85
                    : action.next === 'COMPLETED' && list.itemCount === 0
                      ? 0.4
                      : 1,
              },
            ]}
          >
            {updateList.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryText}>{action.label}</Text>
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginTop: spacing.md },
  emptyBody: { fontSize: 14, marginTop: spacing.xs, textAlign: 'center' },
  header: { marginBottom: spacing.lg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progress: { fontSize: 13, fontWeight: '600' },
  notice: { fontSize: 12, marginTop: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  itemName: { fontSize: 15, fontWeight: '600' },
  itemQty: { fontSize: 12, marginTop: 2 },
  check: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: '#fff', fontSize: 14, fontWeight: '900' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  secondaryBtn: {
    flex: 1,
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    flex: 1.3,
    height: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
