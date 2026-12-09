import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { fetchMyStats, statCards, type StatsResult } from '@/services/stats';

const NEGATIVE_SCORE_COLOR = '#B42318';

/**
 * The signed-in user's streak, score, last shower and points lost (PRD-5.3, `GET /api/me/stats`).
 * Reloads whenever the screen comes back into focus, so the numbers update after logging a shower.
 * Shows a loading state, a retryable error state, and a prompt instead of numbers for users with no showers.
 */
export function StatsPanel({ refreshKey }: { refreshKey: number }) {
  const [result, setResult] = useState<StatsResult | null>(null);

  /** Loads the stats; the returned function stops a slow response from updating a left screen. */
  const load = useCallback(() => {
    let active = true;
    const currentRefreshKey = refreshKey;

    setResult(null);
    fetchMyStats().then((next) => {
      if (active && currentRefreshKey === refreshKey) {
        setResult(next);
      }
    });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  useFocusEffect(load);

  if (result === null) {
    return (
      <View style={styles.centered} accessibilityLabel="Loading your stats">
        <ActivityIndicator />
        <ThemedText themeColor="textSecondary">Loading your stats…</ThemedText>
      </View>
    );
  }

  if (!result.ok) {
    return (
      <View style={styles.centered}>
        <ThemedText accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.errorText}>
          {result.message}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => load()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
          <ThemedText type="smallBold" style={styles.retryText}>
            Try again
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  const cards = statCards(result.stats);
  if (cards === null) {
    return (
      <ThemedView type="backgroundElement" style={styles.emptyCard}>
        <ThemedText type="smallBold" style={styles.cardHeading}>No showers logged yet</ThemedText>
        <ThemedText style={styles.cardLabel}>
          Log your first shower to start a streak and earn points.
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <View style={styles.grid}>
      {cards.map((card) => (
        <StatCard
          key={card.label}
          label={card.label}
          value={card.value}
          valueColor={card.negative ? NEGATIVE_SCORE_COLOR : undefined}
        />
      ))}
    </View>
  );
}

function StatCard({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.card} accessible accessibilityLabel={`${label}: ${value}`}>
      <ThemedText type="small" style={styles.cardLabel}>
        {label}
      </ThemedText>
      <ThemedText style={[styles.value, valueColor ? { color: valueColor } : undefined]}>
        {value}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  centered: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.five,
  },
  errorText: {
    color: NEGATIVE_SCORE_COLOR,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#2563EB',
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  retryText: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
  emptyCard: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Spacing.three,
    backgroundColor: '#DDF7F3',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  value: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: '#07505C',
  },
  cardHeading: {
    color: '#07505C',
  },
  cardLabel: {
    color: '#17616C',
  },
  card: {
    flexBasis: '40%',
    flexGrow: 1,
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Spacing.three,
    backgroundColor: '#D7F5F7',
  },
});
