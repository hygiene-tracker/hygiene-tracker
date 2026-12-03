
import { useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { TopNav } from '@/components/top-nav';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import { apiFetch } from '@/services/api-client';

export default function AccountScreen() {
  const { user, signOut } = useAuth();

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
      <TopNav />

      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="title" style={styles.heading}>
          Account
        </ThemedText>

        <ThemedText themeColor="textSecondary" style={styles.description}>
          Manage your account information and settings.
        </ThemedText>

        <View style={styles.card}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Profile
          </ThemedText>

          <ThemedText style={styles.label}>Display Name</ThemedText>
          <ThemedText style={styles.value}>
            {user?.displayName || 'Not set'}
          </ThemedText>

          <ThemedText style={styles.label}>Email</ThemedText>
          <ThemedText style={styles.value}>
            {user?.email || 'Not available'}
          </ThemedText>

          <ThemedText style={styles.label}>Account Role</ThemedText>
          <ThemedText style={styles.value}>
            {user?.role || 'USER'}
          </ThemedText>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            onPress={() => void handleSignOut()}
            style={styles.logoutButton}>
            <ThemedText style={styles.logoutText}>Sign out</ThemedText>
          </Pressable>
        </View>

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
  },
  content: {
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    padding: 28,
    gap: 20,
  },
  heading: {
    color: '#102A43',
  },
  description: {
    color: '#5B7083',
    lineHeight: 23,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    gap: 10,
    borderWidth: 1,
    borderColor: '#C8D9EF',
  },
  sectionTitle: {
    color: '#102A43',
    marginBottom: 8,
  },
  label: {
    color: '#5B7083',
    fontSize: 13,
    fontWeight: '600',
  },
  value: {
    color: '#102A43',
    marginBottom: 8,
  },
  logoutButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8BB4EA',
    backgroundColor: '#EAF2FF',
  },
  logoutText: {
    color: '#2563EB',
    fontWeight: '700',
  },
  dangerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    gap: 14,
    borderWidth: 1,
    borderColor: '#F1B7B7',
  },
  dangerTitle: {
    color: '#B42318',
  },
  deleteButton: {
    backgroundColor: '#B42318',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    gap: 16,
  },
  modalTitle: {
    color: '#102A43',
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
    backgroundColor: '#EAF2FF',
  },
  cancelButtonText: {
    color: '#102A43',
    fontWeight: '600',
  },
  confirmButton: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#B42318',
    minWidth: 120,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  errorText: {
    color: '#B42318',
    fontSize: 14,
  },
});
