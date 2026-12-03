import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { ShowerLogForm } from '@/components/shower-log-form';
import { StatsPanel } from '@/components/stats-panel';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TopNav } from '@/components/top-nav';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';

/** Home: a greeting, shower logging form, and the signed-in user's stats. */
export function HomeScreen() {
  const { user } = useAuth();
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);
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
        <StatsPanel refreshKey={statsRefreshKey} />
        <ShowerLogForm onLogged={() => setStatsRefreshKey((current) => current + 1)} />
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