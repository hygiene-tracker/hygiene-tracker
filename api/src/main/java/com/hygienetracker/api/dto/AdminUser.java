package com.hygienetracker.api.dto;

/**
 * One user in the admin list ({@code AdminUser} in docs/openapi.yaml). Never includes the email.
 *
 * @param id          the user's ID
 * @param displayName the display name, or {@code null} if not set
 * @param role        {@code USER} or {@code ADMIN}
 * @param banned      whether the user is currently banned
 */
public record AdminUser(long id, String displayName, String role, boolean banned) {}
