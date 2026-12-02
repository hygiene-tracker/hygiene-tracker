import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { AVATARS, avatarSource } from '@/lib/avatars';
import { saveProfile } from '@/services/profile';
import { DISPLAY_NAME_MAX_LENGTH } from '@/validation/display-name';

const colors = {
  ink: '#102A43',
  muted: '#5B7083',
  line: '#C8D9EF',
  blue: '#2563EB',
  success: '#147D64',
  error: '#B42318',
};

/**
 * Lets the signed-in user set their display name and pick a preset avatar (PRD-2.3, #97), saved with
 * `PATCH /api/me`. Shows only the display name and avatar, never the email.
 */
export function ProfileEditor() {
  const { user, updateUser } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [avatar, setAvatar] = useState<string | null>(user?.avatar ?? null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    const result = await saveProfile({ displayName, avatar });
    if (result.ok) {
      await updateUser(result.user);
      setDisplayName(result.user.displayName ?? '');
      setMessage({ text: 'Profile saved.', error: false });
    } else {
      setMessage({ text: result.message, error: true });
    }
    setSaving(false);
  }

  const preview = avatarSource(user?.avatar);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        {preview ? (
          <Image source={preview} style={styles.currentAvatar} accessibilityLabel="Your avatar" />
        ) : (
          <View style={[styles.currentAvatar, styles.noAvatar]} />
        )}
        <View style={styles.headerText}>
          <ThemedText type="subtitle" style={styles.name} numberOfLines={2}>
            {user?.displayName || 'No display name yet'}
          </ThemedText>
          <ThemedText style={styles.muted}>This is how others see you on the leaderboard.</ThemedText>
        </View>
      </View>

      <ThemedText style={styles.label}>Display name</ThemedText>
      <TextInput
        accessibilityLabel="Display name"
        autoCorrect={false}
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        onChangeText={(value) => {
          setDisplayName(value);
          setMessage(null);
        }}
        placeholder="e.g. Fresh Start"
        placeholderTextColor="#8AA0B5"
        style={styles.input}
        value={displayName}
      />

      <ThemedText style={styles.label}>Avatar</ThemedText>
      <View style={styles.grid}>
        {AVATARS.map((option, index) => {
          const selected = avatar === option.key;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityLabel={`Avatar ${index + 1}`}
              accessibilityState={{ selected }}
              onPress={() => {
                setAvatar(option.key);
                setMessage(null);
              }}
              style={[styles.option, selected && styles.selected]}>
              <Image source={option.source} style={styles.optionImage} />
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={saving}
        onPress={() => void handleSave()}
        style={({ pressed }) => [styles.saveButton, (saving || pressed) && styles.dimmed]}>
        {saving ? <ActivityIndicator color="#FFFFFF" /> : <ThemedText style={styles.saveText}>Save profile</ThemedText>}
      </Pressable>
      {message ? (
        <ThemedText
          accessibilityLiveRegion="polite"
          style={[styles.message, { color: message.error ? colors.error : colors.success }]}>
          {message.text}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.four,
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: colors.line,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginBottom: Spacing.two },
  headerText: { flex: 1, gap: Spacing.one },
  currentAvatar: { width: 64, height: 64, borderRadius: 32 },
  noAvatar: { backgroundColor: '#EAF2FF', borderWidth: 1, borderColor: colors.line },
  name: { color: colors.ink },
  muted: { color: colors.muted, fontSize: 14 },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: Spacing.two },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 16,
    backgroundColor: '#FBFDFF',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, maxWidth: 3 * 72 + 2 * Spacing.three },
  option: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: 'transparent', padding: 3 },
  selected: { borderColor: colors.blue },
  optionImage: { width: '100%', height: '100%', borderRadius: 30 },
  saveButton: {
    marginTop: Spacing.three,
    backgroundColor: colors.blue,
    borderRadius: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    alignSelf: 'flex-start',
    minWidth: 140,
  },
  dimmed: { opacity: 0.7 },
  saveText: { color: '#FFFFFF', fontWeight: '700' },
  message: { fontSize: 14 },
});
