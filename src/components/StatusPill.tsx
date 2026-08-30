import { StyleSheet, Text, View } from 'react-native';
import type { ListStatus } from '../api/types';
import { STATUS_LABEL } from '../api/types';
import { radius, spacing, useTheme } from '../theme';

export function StatusPill({ status }: { status: ListStatus }) {
  const t = useTheme();

  const scheme = {
    CREATED: { bg: t.blueSoft, fg: t.blue },
    PENDING: { bg: t.amberSoft, fg: t.amber },
    COMPLETED: { bg: t.greenSoft, fg: t.green },
  }[status];

  return (
    <View style={[styles.pill, { backgroundColor: scheme.bg }]}>
      <Text style={[styles.text, { color: scheme.fg }]}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase' },
});
