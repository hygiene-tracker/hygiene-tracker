import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExternalLink } from '@/components/external-link';
import { GoogleAuthTest } from '@/components/google-auth-test';
import { GithubAuthTest } from '@/components/github-auth-test';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Collapsible } from '@/components/ui/collapsible';
import { WebBadge } from '@/components/web-badge';
import { TopNav } from '@/components/top-nav';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { apiFetch } from '@/services/api-client';

const grayParticles = [
  { size: 7, top: '20%', left: '14%', delay: 0, duration: 3600 },
  { size: 11, top: '34%', right: '16%', delay: 700, duration: 4300 },
  { size: 6, top: '59%', left: '73%', delay: 1200, duration: 3900 },
  { size: 9, top: '78%', left: '24%', delay: 450, duration: 4700 },
  { size: 6, top: '86%', right: '12%', delay: 1600, duration: 3400 },
];

function TestingDecorations() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.backgroundOrb, styles.backgroundOrbTop]} />
      <View style={[styles.backgroundOrb, styles.backgroundOrbBottom]} />
      <View style={styles.grayFigureTop} />
      <View style={styles.grayFigureBottom} />
      {grayParticles.map((particle, index) => (
        <TestingParticle key={index} {...particle} />
      ))}
    </View>
  );
}

function TestingParticle({ size, delay, duration, ...position }: {
  size: number;
  delay: number;
  duration: number;
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
}) {
  const [drift] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(drift, { toValue: 1, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(drift, { toValue: 0, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [delay, drift, duration]);

  return (
    <Animated.View
      style={[
        styles.grayParticle,
        position,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity: drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.2, 0.8, 0.3] }),
          transform: [
            { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-12, 16] }) },
            { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [10, -20] }) },
          ],
        },
      ]}
    />
  );
}

export default function TabTwoScreen() {
  const safeAreaInsets = useSafeAreaInsets();
  const { user } = useAuth();
  const [connectionMessage, setConnectionMessage] = useState('Not tested yet');
  const [checkingConnection, setCheckingConnection] = useState(false);
  const emailPrefix = user?.email.slice(0, 3) ?? '---';
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };
  const handleConnectionTest = async () => {
    setCheckingConnection(true);
    setConnectionMessage('Checking the API and your session…');
    try {
      const healthResponse = await apiFetch('/api/health');
      if (!healthResponse.ok) throw new Error(`Health check returned ${healthResponse.status}`);

      const authResponse = await apiFetch('/api/connection-test');
      if (authResponse.status === 401) throw new Error('The API rejected the saved login token.');
      if (!authResponse.ok) throw new Error(`Authenticated check returned ${authResponse.status}`);

      const result = (await authResponse.json()) as { subject?: string };
      setConnectionMessage(`Connected: Spring Boot accepted your JWT${result.subject ? ` (${result.subject})` : ''}.`);
    } catch (error: unknown) {
      setConnectionMessage(error instanceof Error ? error.message : 'Connection test failed.');
    } finally {
      setCheckingConnection(false);
    }
  };

  const contentPlatformStyle = Platform.select({
    android: {
      paddingTop: 0,
      paddingLeft: 0,
      paddingRight: 0,
      paddingBottom: insets.bottom,
    },
    web: {
      paddingTop: Spacing.six,
      paddingBottom: Spacing.four,
    },
  });

  return (
    <View style={styles.screen}>
      <TestingDecorations />
      <TopNav />
      <ScrollView
        style={styles.scrollView}
        contentInset={insets}
        contentContainerStyle={[styles.contentContainer, contentPlatformStyle]}>
        <ThemedView style={styles.container}>
        <ThemedView style={styles.titleContainer}>
          <ThemedText type="subtitle" style={styles.pageTitle}>Testing</ThemedText>
          <ThemedText type="small" style={styles.pageMeta}>Email prefix: {emailPrefix}</ThemedText>
          <ThemedView type="backgroundElement" style={styles.connectionCheck}>
            <ThemedText type="smallBold" style={styles.cardTitle}>Connection check</ThemedText>
            <ThemedText type="small" style={styles.cardText}>Verifies React, the API, and your authenticated session.</ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Test API connection"
              disabled={checkingConnection}
              onPress={() => void handleConnectionTest()}
              style={({ pressed }) => [styles.connectionButton, pressed && styles.pressed, checkingConnection && styles.disabledButton]}>
              <ThemedText style={styles.connectionButtonText}>{checkingConnection ? 'Testing…' : 'Test connection'}</ThemedText>
            </Pressable>
            <ThemedText type="small" style={styles.cardText} accessibilityLiveRegion="polite">{connectionMessage}</ThemedText>
          </ThemedView>
          <ThemedText style={styles.centerText} themeColor="textSecondary">
            This starter app includes example{'\n'}code to help you get started.
          </ThemedText>

          <ExternalLink href="https://docs.expo.dev" asChild>
            <Pressable style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView type="backgroundElement" style={styles.linkButton}>
                <ThemedText type="link">Expo documentation</ThemedText>
                <SymbolView
            tintColor="#F1F3F5"
                  name={{ ios: 'arrow.up.right.square', android: 'link', web: 'link' }}
                  size={12}
                />
              </ThemedView>
            </Pressable>
          </ExternalLink>
        </ThemedView>

        <ThemedView style={styles.authChecks}>
          <ThemedView type="backgroundElement" style={styles.authCheck}>
            <ThemedText type="subtitle" style={styles.cardTitle}>Google token check</ThemedText>
            <ThemedText type="small" style={styles.cardText}>
              Sign in with Google to send an ID token to the Spring Boot API for validation.
            </ThemedText>
            <GoogleAuthTest />
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.authCheck}>
            <ThemedText type="subtitle" style={styles.cardTitle}>GitHub sign-in check</ThemedText>
            <ThemedText type="small" style={styles.cardText}>
              Sign in with GitHub and exchange the code with the Spring Boot API for an app token.
            </ThemedText>
            <GithubAuthTest />
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.sectionsWrapper}>
          <ThemedView style={[styles.optionsBox, Platform.OS === 'android' && styles.androidOptionsBox]}>
          <Collapsible title="File-based routing">
            <ThemedText type="small">
              This app has two screens: <ThemedText type="code">src/app/index.tsx</ThemedText> and{' '}
              <ThemedText type="code">src/app/explore.tsx</ThemedText>
            </ThemedText>
            <ThemedText type="small">
              The layout file in <ThemedText type="code">src/app/_layout.tsx</ThemedText> sets up
              the tab navigator.
            </ThemedText>
            <ExternalLink href="https://docs.expo.dev/router/introduction">
              <ThemedText type="linkPrimary">Learn more</ThemedText>
            </ExternalLink>
          </Collapsible>

          <Collapsible title="Android, iOS, and web support">
            <ThemedView type="backgroundElement" style={styles.collapsibleContent}>
              <ThemedText type="small">
                You can open this project on Android, iOS, and the web. To open the web version,
                press <ThemedText type="smallBold">w</ThemedText> in the terminal running this
                project.
              </ThemedText>
              <Image
                source={require('@/assets/images/tutorial-web.png')}
                style={styles.imageTutorial}
              />
            </ThemedView>
          </Collapsible>

          <Collapsible title="Images">
            <ThemedText type="small">
              For static images, you can use the <ThemedText type="code">@2x</ThemedText> and{' '}
              <ThemedText type="code">@3x</ThemedText> suffixes to provide files for different
              screen densities.
            </ThemedText>
            <Image source={require('@/assets/images/react-logo.png')} style={styles.imageReact} />
            <ExternalLink href="https://reactnative.dev/docs/images">
              <ThemedText type="linkPrimary">Learn more</ThemedText>
            </ExternalLink>
          </Collapsible>

          <Collapsible title="Light and dark mode components">
            <ThemedText type="small">
              This template has light and dark mode support. The{' '}
              <ThemedText type="code">useColorScheme()</ThemedText> hook lets you inspect what the
              user&apos;s current color scheme is, and so you can adjust UI colors accordingly.
            </ThemedText>
            <ExternalLink href="https://docs.expo.dev/develop/user-interface/color-themes/">
              <ThemedText type="linkPrimary">Learn more</ThemedText>
            </ExternalLink>
          </Collapsible>

          <Collapsible title="Animations">
            <ThemedText type="small">
              This template includes an example of an animated component. The{' '}
              <ThemedText type="code">src/components/ui/collapsible.tsx</ThemedText> component uses
              the powerful <ThemedText type="code">react-native-reanimated</ThemedText> library to
              animate opening this hint.
            </ThemedText>
          </Collapsible>
          </ThemedView>
        </ThemedView>
        {Platform.OS === 'web' && <WebBadge />}
        </ThemedView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#373A40',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  container: {
    maxWidth: MaxContentWidth,
    flexGrow: 1,
    backgroundColor: 'transparent',
  },
  titleContainer: {
    gap: Spacing.three,
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
    backgroundColor: 'transparent',
  },
  backgroundOrb: {
    position: 'absolute',
    width: 290,
    height: 290,
    borderRadius: 145,
    backgroundColor: '#737982',
    opacity: 0.2,
  },
  backgroundOrbTop: {
    top: -150,
    right: -90,
  },
  backgroundOrbBottom: {
    bottom: -170,
    left: -110,
    backgroundColor: '#AEB4BD',
  },
  grayFigureTop: {
    position: 'absolute',
    width: 450,
    height: 120,
    top: '35%',
    left: -220,
    borderWidth: 1,
    borderColor: '#D7DBE0',
    borderRadius: 100,
    opacity: 0.1,
    transform: [{ rotate: '-14deg' }],
  },
  grayFigureBottom: {
    position: 'absolute',
    width: 360,
    height: 150,
    bottom: '12%',
    right: -180,
    borderWidth: 1,
    borderColor: '#F1F3F5',
    borderRadius: 100,
    opacity: 0.08,
    transform: [{ rotate: '18deg' }],
  },
  grayParticle: {
    position: 'absolute',
    backgroundColor: '#E1E5EA',
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 5,
  },
  pageTitle: {
    color: '#F7F8FA',
  },
  pageMeta: {
    color: '#C7CBD1',
  },
  cardTitle: {
    color: '#202329',
  },
  cardText: {
    color: '#34383F',
  },
  centerText: {
    textAlign: 'center',
    color: '#D4D8DE',
  },
  pressed: {
    opacity: 0.7,
  },
  linkButton: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
    justifyContent: 'center',
    gap: Spacing.one,
    alignItems: 'center',
    backgroundColor: '#D9DDE2',
  },
  logoutButton: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
    borderWidth: 1,
    borderColor: '#D25B5B',
  },
  logoutText: {
    color: '#B42318',
    fontWeight: '700',
  },
  connectionCheck: {
    width: '100%',
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Spacing.four,
    backgroundColor: '#D9DDE2',
  },
  connectionButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
    backgroundColor: '#626A75',
  },
  connectionButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.55,
  },
  sectionsWrapper: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    backgroundColor: 'transparent',
  },
  authChecks: {
    gap: Spacing.five,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    backgroundColor: 'transparent',
  },
  optionsBox: {
    gap: Spacing.four,
    marginHorizontal: Spacing.four,
    padding: Spacing.four,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#737982',
    backgroundColor: '#2D3036',
    shadowColor: '#16181C',
    shadowOpacity: 0.32,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },
  androidOptionsBox: {
    marginHorizontal: 0,
    borderRadius: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
  },
  authCheck: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Spacing.four,
    backgroundColor: '#D9DDE2',
  },
  collapsibleContent: {
    alignItems: 'center',
  },
  imageTutorial: {
    width: '100%',
    aspectRatio: 296 / 171,
    borderRadius: Spacing.three,
    marginTop: Spacing.two,
  },
  imageReact: {
    width: 100,
    height: 100,
    alignSelf: 'center',
  },
});
