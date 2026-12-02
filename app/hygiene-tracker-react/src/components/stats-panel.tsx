import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { describeLastShower, fetchMyStats, type StatsResult } from '@/services/stats';

const NEGATIVE_SCORE_COLOR = '#B42318';

/**
 * The signed-in user's streak, score, last shower and points lost (PRD-5.3, `GET /api/me/stats`).
 * Reloads whenever the screen comes back into focus, so the numbers update after logging a shower.
 * Shows a loading state, a retryable error state, and an empty state for users with no showers.
 */
export function StatsPanel() {
  const [result, setResult] = useState<StatsResult | null>(null);

  /** Loads the stats; the returned function stops a slow response from updating a left screen. */
  const load = useCallback(() => {
    let active = true;
    setResult(null);
    fetchMyStats().then((next) => {
      if (active) setResult(next);
    });
    return () => {
      active = false;
    };
  }, []);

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

  const { streak, score, daysSinceLastShower, pointsLostToMissedDays } = result.stats;
  return (
    <View>
      {daysSinceLastShower === null && (
        <ThemedText themeColor="textSecondary" style={styles.emptyNote}>
          No showers logged yet. Log your first one to start a streak.
        </ThemedText>
      )}
      <View style={styles.grid}>
        <StatCard label="Streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} />
        <StatCard
          label="Score (30 days)"
          value={String(score)}
          valueColor={score < 0 ? NEGATIVE_SCORE_COLOR : undefined}
        />
        <StatCard label="Last shower" value={describeLastShower(daysSinceLastShower)} />
        <StatCard label="Points lost to missed days" value={String(pointsLostToMissedDays)} />
      </View>
    </View>
  );
}

function StatCard({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.card} accessible accessibilityLabel={`${label}: ${value}`}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="subtitle" style={valueColor ? { color: valueColor } : undefined}>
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
  emptyNote: {
    marginBottom: Spacing.three,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  card: {
    flexBasis: '40%',
    flexGrow: 1,
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Spacing.three,
  },
});
