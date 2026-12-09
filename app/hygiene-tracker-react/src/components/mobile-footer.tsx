import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

/** A larger native-only footer shown at the end of the Home and Account screens. */
export function MobileFooter({ tone = 'default' }: { tone?: 'default' | 'red' }) {
  const insets = useSafeAreaInsets();
  if (Platform.OS === 'web') return null;
  const androidBottomBuffer = Platform.OS === 'android' ? Spacing.three : 0;

  return (
    <ThemedView
      style={[
        styles.footer,
        tone === 'red' && styles.redFooter,
        { paddingBottom: insets.bottom + androidBottomBuffer + Spacing.five },
      ]}>
      <ThemedText type="subtitle" style={[styles.title, tone === 'red' && styles.redTitle]}>Hygiene Tracker</ThemedText>
      <ThemedText themeColor="textSecondary" style={[styles.description, tone === 'red' && styles.redText]}>
        Build healthy habits, track your progress, and keep your streak going.
      </ThemedText>
      <ThemedText themeColor="textSecondary" style={[styles.credits, tone === 'red' && styles.redText]}>
        © 2026 Hygiene Tracker · CSUMB School of Computing &amp; Design
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  footer: {
    width: '100%',
    minHeight: 150,
    flexShrink: 0,
    paddingHorizontal: Spacing.five,
    paddingTop: Spacing.five,
    borderWidth: 1,
    borderRadius: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderColor: '#C8D9EF',
    backgroundColor: '#F4F8FF',
    gap: Spacing.two,
  },
  redFooter: {
    borderColor: '#8F2E3D',
    backgroundColor: '#3B0B13',
  },
  title: {
    color: '#102A43',
  },
  redTitle: {
    color: '#FFF1F2',
  },
  description: {
    lineHeight: 22,
  },
  credits: {
    marginTop: Spacing.two,
    fontSize: 12,
    lineHeight: 18,
  },
  redText: {
    color: '#F4C7CC',
  },
});
