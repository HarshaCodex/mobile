import { Link, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCreateList, useLists } from '../src/api/hooks';
import type { GroceryList } from '../src/api/types';
import { StatusPill } from '../src/components/StatusPill';
import { purgeNotice, relativeDate } from '../src/lib/format';
import { radius, spacing, useTheme } from '../src/theme';

export default function ListsScreen() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: lists, isLoading, isError, error, refetch, isRefetching } = useLists();
  const createList = useCreateList();

  const onCreate = async () => {
    const list = await createList.mutateAsync({});
    router.push(`/list/${list.id}`);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={t.green} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={[styles.emptyTitle, { color: t.text }]}>Can’t reach the server</Text>
        <Text style={[styles.emptyBody, { color: t.textMuted }]}>
          {(error as Error).message}
        </Text>
        <Pressable onPress={() => refetch()} style={[styles.retry, { borderColor: t.border }]}>
          <Text style={{ color: t.text, fontWeight: '600' }}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={lists}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + 96,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={t.textMuted} />
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={{ fontSize: 44 }}>🧺</Text>
            <Text style={[styles.emptyTitle, { color: t.text }]}>No lists yet</Text>
            <Text style={[styles.emptyBody, { color: t.textMuted }]}>
              Create one and start adding groceries.
            </Text>
          </View>
        }
        renderItem={({ item }) => <ListCard list={item} />}
      />

      <Pressable
        onPress={onCreate}
        disabled={createList.isPending}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: t.green,
            bottom: insets.bottom + spacing.lg,
            opacity: pressed || createList.isPending ? 0.85 : 1,
          },
        ]}
      >
        {createList.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.fabText}>New list</Text>
        )}
      </Pressable>
    </View>
  );
}

function ListCard({ list }: { list: GroceryList }) {
  const t = useTheme();
  const notice = purgeNotice(list.purgeAfter);
  const progress = list.itemCount > 0 ? list.checkedCount / list.itemCount : 0;

  return (
    <Link href={`/list/${list.id}`} asChild>
      <Pressable
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: t.surface, borderColor: t.border, opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: t.text }]} numberOfLines={1}>
            {list.title}
          </Text>
          <StatusPill status={list.status} />
        </View>

        <Text style={[styles.cardMeta, { color: t.textMuted }]}>
          {list.itemCount === 0
            ? 'Empty'
            : `${list.checkedCount} of ${list.itemCount} picked up`}
          {'  ·  '}
          {relativeDate(list.createdAt)}
        </Text>

        {list.itemCount > 0 && (
          <View style={[styles.track, { backgroundColor: t.surfaceAlt }]}>
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: list.status === 'COMPLETED' ? t.green : t.amber,
                  width: `${Math.round(progress * 100)}%`,
                },
              ]}
            />
          </View>
        )}

        {notice && (
          <Text style={[styles.notice, { color: t.textFaint }]}>🕒 {notice}</Text>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginTop: spacing.md },
  emptyBody: { fontSize: 14, marginTop: spacing.xs, textAlign: 'center' },
  retry: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '700' },
  cardMeta: { fontSize: 13, marginTop: spacing.xs },
  track: { height: 5, borderRadius: radius.pill, marginTop: spacing.md, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  notice: { fontSize: 12, marginTop: spacing.sm },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    paddingHorizontal: spacing.xl,
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  fabText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
