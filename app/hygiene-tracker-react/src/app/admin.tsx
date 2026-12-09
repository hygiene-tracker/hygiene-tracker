import { Fragment, useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { TopNav } from '@/components/top-nav';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { apiFetch } from '@/services/api-client';

type AdminUser = {
  id: number;
  displayName: string | null;
  role: 'USER' | 'ADMIN';
  banned: boolean;
};

type AdminUserPage = {
  content: AdminUser[];
  page: number;
  totalPages: number;
};

const fireflies = [
  { size: 7, top: '22%', left: '12%', delay: 0, duration: 3600 },
  { size: 11, top: '30%', right: '18%', delay: 700, duration: 4300 },
  { size: 6, top: '55%', left: '72%', delay: 1200, duration: 3900 },
  { size: 9, top: '72%', left: '26%', delay: 450, duration: 4700 },
  { size: 5, top: '84%', right: '12%', delay: 1600, duration: 3400 },
  { size: 8, top: '44%', left: '48%', delay: 900, duration: 4100 },
];

function BackgroundDecorations() {
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[styles.decoration, styles.decorationTop, { transform: [{ scale: pulse }] }]}
      />
      <Animated.View
        style={[styles.decoration, styles.decorationBottom, { transform: [{ scale: pulse }] }]}
      />
      {fireflies.map((firefly, index) => (
        <FloatingFirefly key={index} {...firefly} />
      ))}
    </View>
  );
}

function FloatingFirefly({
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

  const translateX = drift.interpolate({ inputRange: [0, 1], outputRange: [-14, 18] });
  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [12, -22] });
  const opacity = drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.25, 0.9, 0.35] });

  return (
    <Animated.View
      style={[
        styles.firefly,
        position,
        { width: size, height: size, borderRadius: size / 2, opacity, transform: [{ translateX }, { translateY }] },
      ]}
    />
  );
}

function SettingsButton({
  label,
  isExpanded,
  onPress,
}: {
  label: string;
  isExpanded: boolean;
  onPress: () => void;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const [rotation] = useState(() => new Animated.Value(0));

  const animateHover = (hovered: boolean) => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: hovered ? 1.12 : 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 6,
      }),
      Animated.timing(rotation, {
        toValue: hovered ? 1 : 0,
        duration: 220,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: isExpanded }}
      onHoverIn={() => animateHover(true)}
      onHoverOut={() => animateHover(false)}
      onPress={onPress}
      style={styles.settingsButton}>
      <Animated.View
        style={{
          transform: [
            { scale },
            { rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '18deg'] }) },
          ],
        }}>
        <ThemedText style={styles.settingsButtonText}>⚙</ThemedText>
      </Animated.View>
    </Pressable>
  );
}

function SettingToggle({
  enabled,
  onColor,
  offColor,
  label,
  onToggle,
  disabled = false,
}: {
  enabled: boolean;
  onColor: string;
  offColor: string;
  label: string;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessible
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: enabled }}
      disabled={disabled}
      onPress={onToggle}
      style={[styles.settingToggle, { backgroundColor: enabled ? onColor : offColor }, disabled && styles.disabledToggle]}>
      <View style={[styles.toggleThumb, enabled ? styles.toggleThumbOn : styles.toggleThumbOff]} />
    </Pressable>
  );
}

export default function AdminScreen() {
  const { width } = useWindowDimensions();
  const isMobile = width < 600;
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<number | null>(null);
  const [banningId, setBanningId] = useState<number | null>(null);

  const toggleRole = async (user: AdminUser) => {
    setUpdatingRoleId(user.id);
    setActionError(null);

    try {
      const promoting = user.role === 'USER';
      const response = await apiFetch(`/api/admin/users/${user.id}/admin-role`, {
        method: promoting ? 'PUT' : 'DELETE',
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || `Unable to update role (${response.status})`);
      }

      setUsers((currentUsers) => currentUsers.map((currentUser) => (
        currentUser.id === user.id
          ? { ...currentUser, role: promoting ? 'ADMIN' : 'USER' }
          : currentUser
      )));
    } catch (roleError) {
      setActionError(roleError instanceof Error ? roleError.message : 'Unable to update the user role.');
    } finally {
      setUpdatingRoleId(null);
    }
  };

  /** Bans or unbans the user through the corresponding moderation endpoint. */
  const toggleBanned = async (user: AdminUser) => {
    setActionError(null);
    setBanningId(user.id);
    try {
      const response = await apiFetch(`/api/admin/users/${user.id}/ban`, {
        method: user.banned ? 'DELETE' : 'PUT',
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || `Unable to ${user.banned ? 'unban' : 'ban'} user (${response.status})`);
      }
      setUsers((currentUsers) => currentUsers.map((currentUser) => (
        currentUser.id === user.id
          ? {
              ...currentUser,
              banned: !user.banned,
              // Banning an admin demotes them immediately; unbanning does not restore the role.
              role: user.banned ? currentUser.role : 'USER',
            }
          : currentUser
      )));
    } catch (moderationError) {
      setActionError(moderationError instanceof Error ? moderationError.message : 'Unable to update the ban status.');
    } finally {
      setBanningId(null);
    }
  };

  const deleteUserLocally = (userId: number) => {
    setUsers((currentUsers) => currentUsers.filter((user) => user.id !== userId));
    setExpandedUserId(null);
  };

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const allUsers: AdminUser[] = [];
        let page = 0;
        let totalPages = 1;

        while (page < totalPages) {
          const response = await apiFetch(`/api/admin/users?page=${page}&size=100`);
          if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new Error(body.detail || `Unable to load users (${response.status})`);
          }

          const result = (await response.json()) as AdminUserPage;
          allUsers.push(...result.content);
          totalPages = result.totalPages;
          page = result.page + 1;
        }

        if (active) setUsers(allUsers);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load users.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadUsers();
    return () => {
      active = false;
    };
  }, []);

  return (
    <ThemedView style={styles.page}>
      <BackgroundDecorations />
      <TopNav />
      <ScrollView
        style={styles.contentScroll}
        contentContainerStyle={[styles.content, isMobile && styles.mobileContent]}
        nestedScrollEnabled>
        <ThemedText type="title" style={styles.title}>Admin</ThemedText>
        <ThemedText style={styles.description}>
          Manage users and moderation settings.
        </ThemedText>

        {isLoading ? (
          <ActivityIndicator style={styles.status} />
        ) : error ? (
          <ThemedText style={styles.error}>{error}</ThemedText>
        ) : (
          <ScrollView
            horizontal
            style={styles.tableScroll}
            contentContainerStyle={isMobile ? styles.mobileTableScrollContent : undefined}
            showsHorizontalScrollIndicator={isMobile}
            nestedScrollEnabled>
            <View style={styles.table}>
              <View style={[styles.row, styles.headerRow]}>
                <ThemedText style={[styles.cell, styles.idCell, styles.headerCell]}>ID</ThemedText>
                <ThemedText style={[styles.cell, styles.headerCell]}>Display name</ThemedText>
                <ThemedText style={[styles.cell, styles.headerCell]}>Role</ThemedText>
                <ThemedText style={[styles.cell, styles.headerCell]}>Banned</ThemedText>
                <ThemedText style={[styles.settingsCell, styles.headerCell]}>Settings</ThemedText>
              </View>
              {users.map((user) => {
                const isExpanded = expandedUserId === user.id;
                return (
                  <Fragment key={user.id}>
                    <View accessible style={styles.row}>
                      <ThemedText style={[styles.cell, styles.idCell]}>{user.id}</ThemedText>
                      <ThemedText style={styles.cell}>{user.displayName || '—'}</ThemedText>
                      <ThemedText style={styles.cell}>{user.role}</ThemedText>
                      <ThemedText style={styles.cell}>{user.banned ? 'Yes' : 'No'}</ThemedText>
                      <SettingsButton
                        label={`Settings for ${user.displayName || `user ${user.id}`}`}
                        isExpanded={isExpanded}
                        onPress={() => setExpandedUserId(isExpanded ? null : user.id)}
                      />
                    </View>
                    {isExpanded && (
                      <View style={styles.submenu}>
                        <View style={styles.switchOption}>
                          <ThemedText style={styles.switchLabel}>Admin / User</ThemedText>
                          <SettingToggle
                            enabled={user.role === 'ADMIN'}
                            onColor="#32D583"
                            offColor="#8B5CF6"
                            label="Admin or user"
                            onToggle={() => void toggleRole(user)}
                            disabled={updatingRoleId === user.id}
                          />
                        </View>
                        <View style={styles.switchOption}>
                          <ThemedText style={styles.switchLabel}>Ban / Unban</ThemedText>
                          <SettingToggle
                            enabled={user.banned}
                            onColor="#22D3EE"
                            offColor="#EF4444"
                            label="Ban or unban"
                            onToggle={() => void toggleBanned(user)}
                            disabled={banningId === user.id}
                          />
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Delete account for ${user.displayName || `user ${user.id}`}`}
                          onPress={() => deleteUserLocally(user.id)}
                          style={styles.deleteButton}>
                          <ThemedText style={styles.deleteButtonText}>Delete account</ThemedText>
                        </Pressable>
                        {actionError && expandedUserId === user.id && (
                          <ThemedText style={styles.actionError}>{actionError}</ThemedText>
                        )}
                      </View>
                    )}
                  </Fragment>
                );
              })}
              {users.length === 0 && (
                <ThemedText themeColor="textSecondary" style={styles.empty}>
                  No users found.
                </ThemedText>
              )}
            </View>
          </ScrollView>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#120B20',
  },
  decoration: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.3,
  },
  decorationTop: {
    width: 280,
    height: 280,
    top: -130,
    right: -60,
    backgroundColor: '#8B5CF6',
  },
  decorationBottom: {
    width: 220,
    height: 220,
    bottom: -90,
    left: -70,
    backgroundColor: '#C084FC',
  },
  firefly: {
    position: 'absolute',
    backgroundColor: '#E9D5FF',
    shadowColor: '#C084FC',
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 5,
  },
  content: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
    backgroundColor: 'transparent',
  },
  contentScroll: {
    flex: 1,
  },
  mobileContent: {
    paddingHorizontal: 16,
    paddingVertical: 28,
  },
  title: {
    color: '#FFFFFF',
  },
  description: {
    marginTop: 12,
    color: '#D9D0EA',
  },
  status: {
    marginTop: 32,
    color: '#C4B5FD',
  },
  error: {
    marginTop: 32,
    color: '#FCA5A5',
  },
  tableScroll: {
    marginTop: 32,
    width: '100%',
  },
  mobileTableScrollContent: {
    minWidth: '100%',
  },
  table: {
    minWidth: 740,
    borderWidth: 2,
    borderColor: '#07050D',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#245A78',
    shadowColor: '#05030A',
    shadowOpacity: 0.55,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 2,
    borderBottomColor: '#07050D',
    backgroundColor: '#245A78',
  },
  headerRow: {
    backgroundColor: '#3B8FA8',
  },
  headerCell: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  cell: {
    width: 180,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#F8F7FF',
  },
  idCell: {
    width: 100,
  },
  settingsCell: {
    width: 100,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingsButton: {
    width: 100,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 2,
    borderLeftColor: '#07050D',
    backgroundColor: '#3280A0',
  },
  settingsButtonText: {
    color: '#DDD6FE',
    fontSize: 18,
  },
  submenu: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1C455F',
    borderBottomWidth: 2,
    borderBottomColor: '#07050D',
  },
  switchOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingToggle: {
    width: 76,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#05030A',
    padding: 3,
    justifyContent: 'center',
    shadowColor: '#05030A',
    shadowOpacity: 0.45,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  disabledToggle: {
    opacity: 0.55,
  },
  toggleThumb: {
    width: 34,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F8F7FF',
    borderWidth: 2,
    borderColor: '#05030A',
    shadowColor: '#05030A',
    shadowOpacity: 0.4,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  toggleThumbOn: {
    alignSelf: 'flex-end',
  },
  toggleThumbOff: {
    alignSelf: 'flex-start',
  },
  switchLabel: {
    fontSize: 13,
    color: '#E9E3F5',
  },
  actionError: {
    maxWidth: 220,
    color: '#FCA5A5',
    fontSize: 12,
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#8F304B',
    borderWidth: 1,
    borderColor: '#F38BA8',
  },
  deleteButtonText: {
    color: '#FFF1F4',
    fontSize: 13,
    fontWeight: '700',
  },
  empty: {
    padding: 16,
    color: '#D9D0EA',
  },
});
