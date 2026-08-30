import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { radius, useTheme } from '../theme';

interface Props {
  imageUrl?: string | null;
  emoji?: string | null;
  size?: number;
  dimmed?: boolean;
}

/**
 * Renders a product photo when one exists and an emoji glyph otherwise.
 * expo-image handles disk caching, so a given URL is fetched once per device
 * and we never pay for image hosting or bandwidth ourselves.
 */
export function ItemThumb({ imageUrl, emoji, size = 44, dimmed = false }: Props) {
  const t = useTheme();
  const box = {
    width: size,
    height: size,
    borderRadius: radius.md,
    backgroundColor: t.surfaceAlt,
    opacity: dimmed ? 0.45 : 1,
  };

  if (imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={[box, styles.image]}
        contentFit="cover"
        transition={150}
        cachePolicy="disk"
      />
    );
  }

  return (
    <View style={[box, styles.center]}>
      <Text style={{ fontSize: size * 0.5 }}>{emoji ?? '🛒'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  image: { borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(128,128,128,0.2)' },
});
