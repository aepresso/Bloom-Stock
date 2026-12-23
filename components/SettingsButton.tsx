// Gear that opens Settings. Drawn as an inline SVG so one icon doesn't need an icon
// package, and because a "⚙" character can turn into a colored emoji on iPhone.

import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/lib/theme-context';

/** A ring with eight teeth. The teeth are the dashes of a second, wider ring. */
function gear(color: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}">` +
    '<circle cx="12" cy="12" r="5.6" stroke-width="2.4"/>' +
    '<circle cx="12" cy="12" r="8.1" stroke-width="3" pathLength="16" stroke-dasharray="1 1" stroke-dashoffset="0.5"/>' +
    '</svg>';
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function SettingsButton() {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push('/settings')}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel="Settings"
    >
      <Image source={{ uri: gear(theme.textSecondary) }} style={styles.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 44pt target. The negative margins line the drawn icon up with the page edge and the title.
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10, marginVertical: -4 },
  icon: { width: 24, height: 24 },
});
