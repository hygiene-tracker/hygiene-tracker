import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TopNav } from '@/components/top-nav';
import { avatarSource } from '@/lib/avatars';
import { fetchLeaderboard, type LeaderboardEntry } from '@/services/leaderboard';

const colors = {
  ink: '#0B2B4C',
  muted: '#46627A',
  background: '#032B52',
  oceanDeep: '#021C38',
  surface: '#F8FBFF',
  paleBlue: '#D7E9FF',
  blue: '#1D4ED8',
  line: '#A9C7EE',
  sky: '#78A9E8',
};

const confettiPieces = [
  { left: 8, top: 18, x: -42, y: -28, color: '#F59E0B', rotation: '135deg' },
  { left: 22, top: 8, x: -24, y: -46, color: '#EF476F', rotation: '-110deg' },
  { left: 38, top: 18, x: -8, y: -34, color: '#22C55E', rotation: '160deg' },
  { left: 58, top: 12, x: 12, y: -48, color: '#8B5CF6', rotation: '-145deg' },
  { left: 74, top: 20, x: 34, y: -30, color: '#F97316', rotation: '115deg' },
  { left: 88, top: 12, x: 48, y: -42, color: '#06B6D4', rotation: '-125deg' },
  { left: 14, top: 48, x: -52, y: 8, color: '#2563EB', rotation: '180deg' },
  { left: 84, top: 50, x: 52, y: 10, color: '#EAB308', rotation: '-175deg' },
];

const oceanParticles = [
  { left: 7, top: '78%', size: 5, duration: 5200, distance: 82, drift: -18 },
  { left: 17, top: '62%', size: 3, duration: 4300, distance: 110, drift: 24 },
  { left: 29, top: '88%', size: 6, duration: 6100, distance: 96, drift: -28 },
  { left: 42, top: '70%', size: 4, duration: 4700, distance: 124, drift: 20 },
  { left: 56, top: '92%', size: 3, duration: 3900, distance: 74, drift: -16 },
  { left: 68, top: '66%', size: 5, duration: 5600, distance: 132, drift: 28 },
  { left: 81, top: '84%', size: 4, duration: 4500, distance: 92, drift: -22 },
  { left: 93, top: '58%', size: 6, duration: 6400, distance: 118, drift: 18 },
];

function visibleDisplayName(entry: LeaderboardEntry): string {
  return entry.displayName ?? '—';
}

function Avatar({ keyName, loser = false }: { keyName: string | null; loser?: boolean }) {
  const source = avatarSource(keyName);

  return (
    <View style={loser ? styles.loserAvatar : styles.userAvatar}>
      {source ? (
        <Image
          source={source}
          contentFit="contain"
          style={loser ? styles.loserAvatarImage : styles.userAvatarImage}
          accessibilityLabel={keyName ? `Avatar ${keyName.replace('avatar-', '')}` : 'Avatar'}
        />
      ) : (
        <Text style={loser ? styles.loserAvatarText : styles.userAvatarText}>?</Text>
      )}
    </View>
  );
}

function OceanParticle({ particle }: { particle: (typeof oceanParticles)[number] }) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay((particle.duration * particle.left) / 100),
        Animated.timing(progress, {
          toValue: 1,
          duration: particle.duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [particle, progress]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.oceanParticle,
        { left: `${particle.left}%`, top: particle.top, width: particle.size, height: particle.size, borderRadius: particle.size / 2 },
        {
          opacity: progress.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 0.8, 0.5, 0] }),
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -particle.distance] }) },
            { translateX: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, particle.drift, 0] }) },
            { scale: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.7, 1, 0.8] }) },
          ],
        },
      ]}
    />
  );
}

export default function LeaderboardScreen() {
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [losers, setLosers] = useState<LeaderboardEntry[]>([]);
  const [showLoser, setShowLoser] = useState(false);
  const [loserAnimation] = useState(() => new Animated.Value(0));
  const [confettiFall] = useState(() => new Animated.Value(1));

  const loadLeaderboard = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setLeaderboardEntries([]);
    setLosers([]);
    setShowLoser(false);
    loserAnimation.setValue(0);
    confettiFall.setValue(1);

    fetchLeaderboard()
      .then((response) => {
        const entries = response.top;
        setLeaderboardEntries(entries);
        setLosers(response.losers ?? []);
      })
      .catch((loadError: unknown) => {
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load the leaderboard. Please try again.'
        );
      })
      .finally(() => setIsLoading(false));
  }, [confettiFall, loserAnimation]);

  useFocusEffect(
    useCallback(() => {
      loadLeaderboard();
    }, [loadLeaderboard])
  );

  function toggleLoser() {
    if (showLoser) {
      Animated.timing(loserAnimation, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(() => setShowLoser(false));
      return;
    }

    setShowLoser(true);
    confettiFall.setValue(1);
    Animated.spring(loserAnimation, {
      toValue: 1,
      friction: 5,
      tension: 70,
      useNativeDriver: true,
    }).start();
    Animated.sequence([
      Animated.delay(260),
      Animated.timing(confettiFall, {
        toValue: 0,
        duration: 1000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }

  return (
    <View style={styles.page}>
      <View pointerEvents="none" style={[styles.backgroundOrb, styles.backgroundOrbTop]} />
      <View pointerEvents="none" style={[styles.backgroundOrb, styles.backgroundOrbBottom]} />
      <View pointerEvents="none" style={[styles.oceanWave, styles.oceanWaveTop]} />
      <View pointerEvents="none" style={[styles.oceanWave, styles.oceanWaveBottom]} />
      <View pointerEvents="none" style={[styles.oceanGlow, styles.oceanGlowMiddle]} />
      <View pointerEvents="none" style={styles.oceanParticleLayer}>
        {oceanParticles.map((particle, index) => (
          <OceanParticle key={`ocean-particle-${index}`} particle={particle} />
        ))}
      </View>
      <TopNav />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrowDot} />
          <Text style={styles.eyebrow}>MONTHLY LEADERBOARD</Text>
        </View>
        <Text style={styles.title}>Leaderboard</Text>
        <Text style={styles.copy}>A simple look at who needs a little extra motivation this month.</Text>

        <View style={styles.card}>
          <View style={styles.tableHeader}>
            <Text style={[styles.headerLabel, styles.displayNameColumn]}>Display name</Text>
            <Text style={[styles.headerLabel, styles.scoreColumn]}>Score</Text>
            <Text style={[styles.headerLabel, styles.streakColumn]}>Streak</Text>
          </View>

          {isLoading ? (
            <View style={styles.feedback}><ActivityIndicator color={colors.blue} /></View>
          ) : error ? (
            <View style={styles.feedback}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={loadLeaderboard}><Text style={styles.retryText}>Try again</Text></Pressable>
            </View>
          ) : leaderboardEntries.length === 0 ? (
            <View style={styles.feedback}>
              <Text style={styles.emptyText}>No leaderboard users were returned.</Text>
            </View>
          ) : leaderboardEntries.map((entry) => (
              <View key={entry.userId} style={styles.tableRow}>
                <View style={[styles.displayNameCell, styles.displayNameColumn]}>
                  <Avatar keyName={entry.avatar} />
                  <Text style={styles.userName}>{visibleDisplayName(entry)}</Text>
                </View>
                <Text style={[styles.score, styles.scoreColumn]}>{entry.score ?? '—'}</Text>
                <Text style={[styles.score, styles.streakColumn]}>
                  {entry.streak === null ? '—' : `${entry.streak}d`}
                </Text>
              </View>
            ))}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Display loser"
            onPress={toggleLoser}
            style={({ pressed }) => [styles.loserButton, pressed && styles.buttonPressed]}>
            <Text style={styles.loserButtonText}>{showLoser ? 'Hide Loser' : 'Display Loser'}</Text>
          </Pressable>

          {showLoser && (
            <Animated.View
              style={[
                styles.loserPanel,
                {
                  opacity: loserAnimation,
                  transform: [
                    { scale: loserAnimation.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) },
                    { translateY: loserAnimation.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
                  ],
                },
              ]}>
              <View pointerEvents="none" style={styles.confettiLayer}>
                {confettiPieces.map((piece, index) => (
                  <Animated.View
                    key={`confetti-${index}`}
                    style={[
                      styles.confettiPiece,
                      { left: `${piece.left}%`, top: piece.top, backgroundColor: piece.color },
                      {
          opacity: confettiFall.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
                        transform: [
                          { translateX: loserAnimation.interpolate({ inputRange: [0, 1], outputRange: [0, piece.x] }) },
                          { translateY: loserAnimation.interpolate({ inputRange: [0, 1], outputRange: [0, piece.y] }) },
            { translateY: confettiFall.interpolate({ inputRange: [0, 1], outputRange: [70, 0] }) },
                          { rotate: loserAnimation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', piece.rotation] }) },
                        ],
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.loserKicker}>LOWEST SCORE</Text>
              {losers.length === 0 ? (
                <Text style={styles.loserEmpty}>No scored users are available yet.</Text>
              ) : (
                losers.map((entry) => (
                  <View key={`loser-${entry.userId}`} style={styles.loserRow}>
                    <Avatar keyName={entry.avatar} loser />
                    <View style={styles.loserCopy}>
                      <Text style={styles.loserName}>{visibleDisplayName(entry)}</Text>
                      <Text style={styles.loserScore}>Score {entry.score ?? '—'} · Streak {entry.streak ?? '—'}</Text>
                    </View>
                  </View>
                ))
              )}
            </Animated.View>
          )}
        </View>

        <View style={styles.noteRow}>
          <View style={styles.noteMark}><Text style={styles.noteMarkText}>i</Text></View>
          <Text style={styles.note}>Profile and activity fields appear as data is added.</Text>
        </View>
        </View>
        <View style={styles.footer}>
          <Text style={styles.footerText}>© 2026 Hygiene Tracker</Text>
          <View style={styles.footerLinks}>
            <Text style={styles.footerText}>Jaime Serrano, Leonardo Lopez, Hugo Ruiz-Mireles</Text>
            <View style={styles.footerDot} />
            <Text style={styles.footerText}>CSUMB School of Computing &amp; Design</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, width: '100%' },
  backgroundOrb: { position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: '#2389D0', opacity: 0.2 },
  backgroundOrbTop: { top: -150, right: -100 },
  backgroundOrbBottom: { bottom: -180, left: -120 },
  oceanWave: { position: 'absolute', width: 760, height: 230, borderRadius: 180, borderWidth: 1, borderColor: '#5CB9F2', opacity: 0.14 },
  oceanWaveTop: { top: 105, left: -260, transform: [{ rotate: '-8deg' }] },
  oceanWaveBottom: { bottom: 80, right: -270, transform: [{ rotate: '10deg' }] },
  oceanGlow: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: '#1376B7', opacity: 0.2 },
  oceanGlowMiddle: { top: '42%', left: '38%' },
  oceanParticleLayer: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  oceanParticle: { position: 'absolute', backgroundColor: '#FFFFFF', shadowColor: '#FFFFFF', shadowOpacity: 0.9, shadowRadius: 8, elevation: 2 },
  content: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 28, paddingTop: 56, paddingBottom: 48 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  eyebrowDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  eyebrow: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: '#FFFFFF', fontSize: 48, lineHeight: 54, fontWeight: '800', letterSpacing: -2 },
  copy: { color: '#E6F5FF', fontSize: 16, lineHeight: 24, marginTop: 16, maxWidth: 430 },
  card: { backgroundColor: colors.surface, borderRadius: 26, overflow: 'hidden', paddingHorizontal: 22, paddingVertical: 8, marginTop: 36, borderWidth: 1, borderColor: colors.line, shadowColor: colors.blue, shadowOpacity: 0.12, shadowRadius: 25, shadowOffset: { width: 0, height: 12 }, elevation: 4 },
  tableHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginHorizontal: -22, paddingHorizontal: 22, backgroundColor: colors.paleBlue, borderBottomWidth: 1, borderBottomColor: colors.line },
  headerLabel: { color: colors.blue, fontSize: 11, fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase' },
  displayNameColumn: { flex: 1 },
  scoreColumn: { width: 62, textAlign: 'right' },
  streakColumn: { width: 62, textAlign: 'right' },
  tableRow: { flexDirection: 'row', alignItems: 'center', minHeight: 78, borderBottomWidth: 1, borderBottomColor: colors.paleBlue },
  displayNameCell: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  userAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.paleBlue, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  userAvatarImage: { width: 42, height: 42, borderRadius: 21 },
  userAvatarText: { color: colors.blue, fontSize: 15, fontWeight: '800' },
  userName: { color: colors.ink, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  score: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  feedback: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  errorText: { color: '#B42318', fontSize: 13, textAlign: 'center' },
  emptyText: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  retryText: { color: colors.blue, fontSize: 13, fontWeight: '700' },
  loserButton: { backgroundColor: colors.blue, borderRadius: 14, alignItems: 'center', paddingVertical: 13, marginTop: 18 },
  buttonPressed: { opacity: 0.78 },
  loserButtonText: { color: colors.surface, fontSize: 13, fontWeight: '800', letterSpacing: 0.4 },
  loserPanel: { backgroundColor: colors.paleBlue, borderRadius: 18, padding: 16, marginTop: 14, borderWidth: 1, borderColor: colors.sky },
  confettiLayer: { position: 'absolute', left: 0, right: 0, top: 0, height: 72, overflow: 'visible' },
  confettiPiece: { position: 'absolute', width: 7, height: 12, borderRadius: 2 },
  loserKicker: { color: colors.blue, fontSize: 10, fontWeight: '800', letterSpacing: 1.4, marginBottom: 12 },
  loserEmpty: { color: colors.muted, fontSize: 13 },
  loserRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  loserAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  loserAvatarImage: { width: 32, height: 32, borderRadius: 16 },
  loserAvatarText: { color: colors.blue, fontSize: 13, fontWeight: '800' },
  loserCopy: { flex: 1 },
  loserName: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  loserScore: { color: colors.muted, fontSize: 12, marginTop: 3 },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 28 },
  noteMark: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  noteMarkText: { color: colors.blue, fontSize: 17, fontWeight: '800' },
  note: { color: '#E6F5FF', fontSize: 12, lineHeight: 18, flex: 1 },
  footer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 28, paddingVertical: 20, borderTopWidth: 1, borderTopColor: '#8ED8FF' },
  footerText: { color: '#E6F5FF', fontSize: 11 },
  footerLinks: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  footerDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.sky },
});
