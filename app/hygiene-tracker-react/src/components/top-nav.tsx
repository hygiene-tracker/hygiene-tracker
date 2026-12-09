import { Link, usePathname, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, type PressableProps } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';

const tabs = [
  { label: 'Home', href: '/' as const },
  { label: 'Testing', href: '/explore' as const },
  { label: 'Leaderboard', href: '/leaderboard' as const },
  { label: 'Account', href: '/account' as const },
  { label: 'Admin', href: '/admin' as const },
];

export function TopNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isMobile = width < 600;
  const [menuOpen, setMenuOpen] = useState(false);
  const visibleTabs = tabs.filter(
    (tab) => (tab.href !== '/admin' && tab.href !== '/explore') || user?.role === 'ADMIN'
  );

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname, isMobile]);

  const renderTab = (tab: (typeof tabs)[number]) => {
    const isActive = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
    return (
      <Link key={tab.href} href={tab.href as unknown as Href} asChild>
        <NavButton
          label={tab.label}
          isActive={isActive}
          onPress={() => {
            if (isMobile) setMenuOpen(false);
          }}
        />
      </Link>
    );
  };

  return (
    <ThemedView
      style={[styles.bar, { borderBottomColor: '#C8D9EF', paddingTop: Math.max(insets.top, Spacing.two) }]}
    >
      <ThemedView style={[styles.inner, isMobile && styles.mobileInner]}>
        <ThemedText type="smallBold" style={styles.brand}>Hygiene Tracker</ThemedText>
        {isMobile ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            accessibilityState={{ expanded: menuOpen }}
            onPress={() => setMenuOpen((open) => !open)}
            style={styles.menuButton}>
            <ThemedText style={styles.menuButtonText}>{menuOpen ? '×' : '☰'}</ThemedText>
          </Pressable>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsScroll}
            contentContainerStyle={styles.tabsContent}>
            <ThemedView style={styles.tabs}>{visibleTabs.map(renderTab)}</ThemedView>
          </ScrollView>
        )}
      </ThemedView>
      {isMobile && menuOpen && (
        <ThemedView style={styles.mobileMenu}>{visibleTabs.map(renderTab)}</ThemedView>
      )}
    </ThemedView>
  );
}

function NavButton({ label, isActive, ...pressableProps }: { label: string; isActive: boolean } & PressableProps) {
  const [scale] = useState(() => new Animated.Value(1));
  const [hovered, setHovered] = useState(false);

  const animateScale = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 24,
      bounciness: 5,
    }).start();
  };

  return (
    <Pressable
      {...pressableProps}
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      onHoverIn={() => {
        setHovered(true);
        animateScale(1.045);
      }}
      onHoverOut={() => {
        setHovered(false);
        animateScale(1);
      }}
      onPressIn={() => animateScale(0.98)}
      onPressOut={() => animateScale(hovered ? 1.045 : 1)}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
      <Animated.View
        style={[
          styles.tabOutline,
          isActive ? styles.activeTab : styles.inactiveTab,
          { transform: [{ scale }] },
        ]}>
        <ThemedText type="small" style={{ color: isActive ? '#2563EB' : '#5B7083' }}>
          {label}
        </ThemedText>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
  },
  inner: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  mobileInner: {
    justifyContent: 'space-between',
  },
  brand: {
    flexShrink: 0,
    marginRight: Spacing.three,
    color: '#102A43',
  },
  menuButton: {
    minWidth: 44,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Spacing.two,
    backgroundColor: '#EAF2FF',
  },
  menuButtonText: {
    color: '#2563EB',
    fontSize: 24,
    lineHeight: 28,
  },
  mobileMenu: {
    width: '100%',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    gap: Spacing.two,
    backgroundColor: '#FFFFFF',
  },
  tabsScroll: {
    flex: 1,
  },
  tabsContent: {
    flexGrow: 1,
  },
  tabs: {
    flexDirection: 'row',
    gap: Spacing.two,
    backgroundColor: '#FFFFFF',
  },
  tab: {
    padding: Spacing.one,
  },
  tabOutline: {
    minWidth: 84,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
    borderWidth: 1,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#EAF2FF',
    borderColor: '#8BB4EA',
  },
  inactiveTab: {
    backgroundColor: '#FFFFFF',
    borderColor: '#C8D9EF',
  },
  pressed: {
    opacity: 0.7,
  },
});
