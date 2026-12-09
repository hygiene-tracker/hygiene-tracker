
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ProfileEditor } from '@/components/profile-editor';
import { MobileFooter } from '@/components/mobile-footer';
import { TopNav } from '@/components/top-nav';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import { apiFetch } from '@/services/api-client';

const redParticles = [
  { size: 8, top: '22%', left: '12%', delay: 0, duration: 3600 },
  { size: 12, top: '32%', right: '15%', delay: 700, duration: 4300 },
  { size: 6, top: '58%', left: '72%', delay: 1200, duration: 3900 },
  { size: 10, top: '76%', left: '24%', delay: 450, duration: 4700 },
  { size: 6, top: '86%', right: '12%', delay: 1600, duration: 3400 },
];

function AccountDecorations() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.backgroundOrb, styles.backgroundOrbTop]} />
      <View style={[styles.backgroundOrb, styles.backgroundOrbBottom]} />
      <View style={styles.redFigureTop} />
      <View style={styles.redFigureBottom} />
      {redParticles.map((particle, index) => (
        <AccountParticle key={index} {...particle} />
      ))}
    </View>
  );
}

function AccountParticle({
  size,
  delay,
  duration,
  ...position
}: {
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

  const opacity = drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.2, 0.85, 0.3] });
  const translateX = drift.interpolate({ inputRange: [0, 1], outputRange: [-12, 16] });
  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [10, -20] });

  return (
    <Animated.View
      style={[
        styles.redParticle,
        position,
        { width: size, height: size, borderRadius: size / 2, opacity, transform: [{ translateX }, { translateY }] },
      ]}
    />
  );
}

export default function AccountScreen() {
  const { signOut } = useAuth();

  const [confirmVisible, setConfirmVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDeleteAccount() {
    setIsDeleting(true);
    setError(null);

    try {
      const response = await apiFetch('/api/account', {
        method: 'DELETE',
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(
          body.detail || `Account deletion failed (${response.status})`
        );
      }

      await signOut();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while deleting your account.'
      );
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.replace('/login');
  }

  return (
    <ThemedView style={styles.page}>
      <AccountDecorations />
      <TopNav />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ThemedText type="title" style={styles.heading}>
          Account
        </ThemedText>

        <ThemedText themeColor="textSecondary" style={styles.description}>
          Set your display name and avatar, or delete your account.
        </ThemedText>

        <ProfileEditor />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          onPress={() => void handleSignOut()}
          style={styles.logoutButton}>
          <ThemedText style={styles.logoutText}>Sign out</ThemedText>
        </Pressable>

        <View style={styles.dangerCard}>
          <ThemedText type="subtitle" style={styles.dangerTitle}>
            Delete Account
          </ThemedText>

          <ThemedText style={styles.description}>
            Permanently delete your account and its associated shower
            activity. This action cannot be undone.
          </ThemedText>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setConfirmVisible(true);
            }}
            style={styles.deleteButton}>
            <ThemedText style={styles.deleteButtonText}>
              Delete My Account
            </ThemedText>
          </Pressable>
        </View>

        <MobileFooter tone="red" />
      </ScrollView>

      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isDeleting) setConfirmVisible(false);
        }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ThemedText type="subtitle" style={styles.modalTitle}>
              Are you sure?
            </ThemedText>

            <ThemedText style={styles.description}>
              Your account and associated shower activity will be
              permanently deleted. You will be signed out immediately.
            </ThemedText>

            {error && (
              <ThemedText style={styles.errorText}>
                {error}
              </ThemedText>
            )}

            <View style={styles.modalActions}>
              <Pressable
                disabled={isDeleting}
                onPress={() => setConfirmVisible(false)}
                style={styles.cancelButton}>
                <ThemedText style={styles.cancelButtonText}>
                  Cancel
                </ThemedText>
              </Pressable>

              <Pressable
                disabled={isDeleting}
                onPress={handleDeleteAccount}
                style={styles.confirmButton}>
                {isDeleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <ThemedText style={styles.confirmButtonText}>
                    Yes, Delete
                  </ThemedText>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#21060B',
  },
  backgroundOrb: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: '#A51F3A',
    opacity: 0.28,
  },
  backgroundOrbTop: {
    top: -150,
    right: -90,
  },
  backgroundOrbBottom: {
    bottom: -170,
    left: -110,
    backgroundColor: '#D13B52',
  },
  redFigureTop: {
    position: 'absolute',
    width: 440,
    height: 120,
    top: '34%',
    left: -220,
    borderWidth: 1,
    borderColor: '#FF8FA3',
    borderRadius: 100,
    opacity: 0.12,
    transform: [{ rotate: '-14deg' }],
  },
  redFigureBottom: {
    position: 'absolute',
    width: 360,
    height: 150,
    bottom: '12%',
    right: -180,
    borderWidth: 1,
    borderColor: '#FFB0BC',
    borderRadius: 100,
    opacity: 0.1,
    transform: [{ rotate: '18deg' }],
  },
  redParticle: {
    position: 'absolute',
    backgroundColor: '#FFB0BC',
    shadowColor: '#FF6F86',
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 5,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    padding: 28,
    gap: 20,
  },
  heading: {
    color: '#FFF1F2',
  },
  description: {
    color: '#FFD0D7',
    lineHeight: 23,
  },
  logoutButton: {
    alignSelf: 'flex-start',
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C13A51',
    backgroundColor: '#5A111D',
  },
  logoutText: {
    color: '#FFE1E6',
    fontWeight: '700',
  },
  dangerCard: {
    backgroundColor: '#501019',
    borderRadius: 16,
    padding: 24,
    gap: 14,
    borderWidth: 1,
    borderColor: '#C13A51',
  },
  dangerTitle: {
    color: '#FFB0BC',
  },
  deleteButton: {
    backgroundColor: '#D13B52',
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#501019',
    borderRadius: 16,
    padding: 24,
    gap: 16,
  },
  modalTitle: {
    color: '#FFF4F6',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#781D2D',
  },
  cancelButtonText: {
    color: '#FFE1E6',
    fontWeight: '600',
  },
  confirmButton: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#D13B52',
    minWidth: 120,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  errorText: {
    color: '#FFB0BC',
    fontSize: 14,
  },
});
