/**
 * The preset avatars a user can pick (PRD-2). The keys must match `AVATAR_KEYS` in the API's
 * `ProfileService`; each key's image is `assets/images/avatars/<key>.png`
 * (`require` turns a bundled image into a numeric asset id).
 */
export const AVATARS: readonly { key: string; source: number }[] = [
  { key: 'avatar-1', source: require('@/assets/images/avatars/avatar-1.png') },
  { key: 'avatar-2', source: require('@/assets/images/avatars/avatar-2.png') },
  { key: 'avatar-3', source: require('@/assets/images/avatars/avatar-3.png') },
  { key: 'avatar-4', source: require('@/assets/images/avatars/avatar-4.png') },
  { key: 'avatar-5', source: require('@/assets/images/avatars/avatar-5.png') },
  { key: 'avatar-6', source: require('@/assets/images/avatars/avatar-6.png') },
];

/** The image for an avatar key, or `null` if the user has none (or an unknown key). */
export function avatarSource(key: string | null | undefined): number | null {
  return AVATARS.find((avatar) => avatar.key === key)?.source ?? null;
}
