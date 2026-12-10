import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ShowerHistory } from '@/components/shower-history';
import { ShowerLogForm } from '@/components/shower-log-form';
import { StatsPanel } from '@/components/stats-panel';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TopNav } from '@/components/top-nav';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { MobileFooter } from '@/components/mobile-footer';
import { useAuth } from '@/context/auth-context';

/** Home: a greeting, the signed-in user's stats, the shower logging form and their shower history. */
export function HomeScreen() {
  const { user } = useAuth();
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);
  const greeting = user?.displayName ? `Hi, ${user.displayName}` : 'Welcome back';

  return (
    <ThemedView style={styles.page}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[styles.backgroundOrb, styles.backgroundOrbTop]} />
        <View style={[styles.backgroundOrb, styles.backgroundOrbBottom]} />
        <View style={styles.backgroundWave} />
      </View>
      <TopNav />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ThemedText type="title" style={styles.title} accessibilityRole="header">
          {greeting}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          Your streak and score update every time you log a shower.
        </ThemedText>
        <StatsPanel refreshKey={statsRefreshKey} />
        <ShowerLogForm onLogged={() => setStatsRefreshKey((current) => current + 1)} />
        <ShowerHistory refreshKey={statsRefreshKey} />
        <MobileFooter />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#07505C',
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  subtitle: {
    marginBottom: Spacing.two,
    color: '#D6F7FA',
  },
  title: {
    color: '#F3FEFF',
  },
  backgroundOrb: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    opacity: 0.2,
  },
  backgroundOrbTop: {
    top: -150,
    right: -90,
    backgroundColor: '#2BCDDD',
  },
  backgroundOrbBottom: {
    bottom: -150,
    left: -90,
    backgroundColor: '#79DDB7',
  },
  backgroundWave: {
    position: 'absolute',
    width: 460,
    height: 130,
    top: '42%',
    left: -220,
    borderWidth: 1,
    borderColor: '#B4F0F5',
    borderRadius: 100,
    opacity: 0.16,
    transform: [{ rotate: '-15deg' }],
  },
});
