import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { describeShower, fetchMyShowers, type LoggedShower } from '@/services/showers';

const ERROR_COLOR = '#B42318';

type HistoryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; showers: LoggedShower[]; page: number; totalPages: number };

/**
 * The signed-in user's logged showers, newest first (PRD-4, #43, `GET /api/showers`).
 * Reloads when the screen comes back into focus and whenever `refreshKey` changes, so a new
 * shower shows up right after it is logged. "Show more" loads the next page.
 */
export function ShowerHistory({ refreshKey }: { refreshKey: number }) {
  const [state, setState] = useState<HistoryState>({ status: 'loading' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  /** Loads the first page; the returned function stops a slow response from updating a left screen. */
  const load = useCallback(() => {
    let active = true;

    setState({ status: 'loading' });
    setMoreError(null);
    fetchMyShowers(0).then((result) => {
      if (!active) return;
      setState(
        result.ok
          ? { status: 'loaded', showers: result.page.content, page: 0, totalPages: result.page.totalPages }
          : { status: 'error', message: result.message }
      );
    });

    return () => {
      active = false;
    };
    // refreshKey is a dependency so that logging a shower reloads the history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  useFocusEffect(load);

  async function loadMore() {
    if (state.status !== 'loaded') return;

    setLoadingMore(true);
    setMoreError(null);
    const result = await fetchMyShowers(state.page + 1);
    setLoadingMore(false);

    if (!result.ok) {
      setMoreError(result.message);
      return;
    }
    setState({
      status: 'loaded',
      showers: [...state.showers, ...result.page.content],
      page: result.page.page,
      totalPages: result.page.totalPages,
    });
  }

  return (
    <ThemedView type="backgroundElement" style={styles.container}>
      <ThemedText type="smallBold" style={styles.heading} role="heading" aria-level={2}>
        Shower history
      </ThemedText>
      {state.status === 'loading' && (
        <View style={styles.centered} accessibilityLabel="Loading your shower history">
          <ActivityIndicator />
          <ThemedText style={styles.muted}>Loading your shower history…</ThemedText>
        </View>
      )}
      {state.status === 'error' && (
        <View style={styles.centered}>
          <ThemedText accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.errorText}>
            {state.message}
          </ThemedText>
          <Button label="Try again" onPress={() => load()} />
        </View>
      )}
      {state.status === 'loaded' && state.showers.length === 0 && (
        <ThemedText style={styles.muted}>Your logged showers will show up here.</ThemedText>
      )}
      {state.status === 'loaded' && state.showers.length > 0 && (
        <View style={styles.list}>
          {state.showers.map((shower) => {
            const { date, summary } = describeShower(shower);
            return (
              <View key={shower.id} style={styles.row} accessible accessibilityLabel={`${date}: ${summary}`}>
                <ThemedText type="smallBold" style={styles.heading}>
                  {date}
                </ThemedText>
                <ThemedText type="small" style={styles.muted}>
                  {summary}
                </ThemedText>
              </View>
            );
          })}
          {moreError && (
            <ThemedText accessibilityRole="alert" style={styles.errorText}>
              {moreError}
            </ThemedText>
          )}
          {state.page + 1 < state.totalPages && (
            <Button
              label={loadingMore ? 'Loading…' : 'Show more'}
              disabled={loadingMore}
              onPress={loadMore}
            />
          )}
        </View>
      )}
    </ThemedView>
  );
}

function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.pressed]}>
      <ThemedText type="smallBold" style={styles.buttonText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Spacing.three,
    backgroundColor: '#DDF7F3',
  },
  heading: {
    color: '#07505C',
  },
  muted: {
    color: '#17616C',
  },
  centered: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  errorText: {
    color: ERROR_COLOR,
    textAlign: 'center',
  },
  list: {
    gap: Spacing.two,
  },
  row: {
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: '#B4E4E8',
  },
  button: {
    alignSelf: 'center',
    backgroundColor: '#1B9B8A',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  buttonText: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
});
