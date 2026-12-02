import { ScrollView, StyleSheet } from 'react-native';

import { StatsPanel } from '@/components/stats-panel';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TopNav } from '@/components/top-nav';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';

/** Home: a greeting and the signed-in user's stats (PRD-5.3). */
export function HomeScreen() {
  const { user } = useAuth();
  const greeting = user?.displayName ? `Hi, ${user.displayName}` : 'Welcome back';

  return (
    <ThemedView style={styles.page}>
      <TopNav />
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="title" accessibilityRole="header">
          {greeting}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          Your streak and score update every time you log a shower.
        </ThemedText>
        <StatsPanel />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  subtitle: {
    marginBottom: Spacing.two,
  },
});
