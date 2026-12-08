package com.hygienetracker.api.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.hygienetracker.api.dto.AdminUser;
import com.hygienetracker.api.dto.AdminUserPage;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Admin actions on other users (PRD-7): list users for moderation, grant or revoke the admin role
 * (#138) and ban users (#135). Callers are already checked as admins by {@code SecurityConfig}.
 */
@Service
public class AdminService {

    static final String ADMIN = "ADMIN";
    static final String USER = "USER";

    private final JdbcTemplate jdbc;

    public AdminService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * One page of users, ordered by ID, with their role and whether they are banned.
     *
     * @param banned {@code true} for banned users only, {@code false} for the others, {@code null} for all
     */
    @Transactional(readOnly = true)
    public AdminUserPage listUsers(int page, int size, Boolean banned) {
        String where = banned == null ? "" : banned ? " WHERE b.user_id IS NOT NULL" : " WHERE b.user_id IS NULL";
        String from = " FROM users u LEFT JOIN bans b ON b.user_id = u.id" + where;

        Long total = jdbc.queryForObject("SELECT COUNT(*)" + from, Long.class);
        long totalElements = total == null ? 0 : total;
        List<AdminUser> content = jdbc.query(
                "SELECT u.id, u.display_name, u.role, b.user_id IS NOT NULL AS banned" + from
                        + " ORDER BY u.id LIMIT ? OFFSET ?",
                (row, i) -> new AdminUser(
                        row.getLong("id"),
                        row.getString("display_name"),
                        row.getString("role"),
                        row.getBoolean("banned")),
                size, (long) page * size);

        int totalPages = (int) ((totalElements + size - 1) / size);
        return new AdminUserPage(content, page, size, totalElements, totalPages);
    }

    /** Makes an unbanned user an admin. Doing it twice changes nothing. */
    @Transactional
    public void grantAdmin(long adminId, long userId) {
        setRole(adminId, userId, ADMIN);
    }

    /**
     * Makes an admin a regular user. They lose admin access on their next request, because access
     * checks read the role from the database.
     *
     * @throws OwnRoleException if an admin tries to revoke their own role
     */
    @Transactional
    public void revokeAdmin(long adminId, long userId) {
        if (adminId == userId) {
            throw new OwnRoleException();
        }
        setRole(adminId, userId, USER);
    }

    /** Removes a user's current ban. Unbanning an already-free user changes nothing. */
    @Transactional
    public void unbanUser(long adminId, long userId) {
        lockAndCheck(adminId, userId);
        jdbc.update("DELETE FROM bans WHERE user_id = ?", userId);
    }

    /**
     * Bans the user, which hides them from the leaderboard. Their account and showers are kept.
     * Banning a banned user changes nothing.
     *
     * @param reason optional, already checked to be at most 200 characters
     * @throws OwnBanException if an admin tries to ban themselves
     */
    @Transactional
    public void ban(long adminId, long userId, String reason) {
        if (adminId == userId) {
            throw new OwnBanException();
        }
        lockAndCheck(adminId, userId);
        jdbc.update(
                "INSERT INTO bans (user_id, admin_id, reason) VALUES (?, ?, ?) ON CONFLICT (user_id) DO NOTHING",
                userId, adminId, reason);
        // A ban always removes admin access. Unbanning intentionally does not restore it.
        jdbc.update("UPDATE users SET role = ? WHERE id = ?", USER, userId);
    }

    private void setRole(long adminId, long userId, String role) {
        lockAndCheck(adminId, userId);
        if (ADMIN.equals(role) && isBanned(userId)) {
            throw new BannedUserException();
        }
        jdbc.update("UPDATE users SET role = ? WHERE id = ?", role, userId);
    }

    private boolean isBanned(long userId) {
        Boolean banned = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM bans WHERE user_id = ?)", Boolean.class, userId);
        return Boolean.TRUE.equals(banned);
    }

    /**
     * Locks both users' rows (in ID order, so two requests can't deadlock) and checks the caller is
     * still an admin and the target exists. The lock makes two admin actions on the same users run
     * one after the other: if one revokes the other, the second finds it is no longer an admin and
     * gets 403, so two admins revoking each other at the same moment can't leave no admin.
     */
    private void lockAndCheck(long adminId, long userId) {
        Map<Long, String> roles = new HashMap<>();
        jdbc.query(
                "SELECT id, role FROM users WHERE id IN (?, ?) ORDER BY id FOR UPDATE",
                (RowCallbackHandler) row -> roles.put(row.getLong("id"), row.getString("role")),
                adminId, userId);

        if (!ADMIN.equals(roles.get(adminId))) {
            throw new AccessDeniedException("No longer an admin");
        }
        if (!roles.containsKey(userId)) {
            throw new UserNotFoundException();
        }
    }

    /** An admin tried to revoke their own role (409). */
    public static class OwnRoleException extends RuntimeException {
        public OwnRoleException() {
            super("You can't revoke your own admin role");
        }
    }

    /** An admin tried to ban themselves (409). */
    public static class OwnBanException extends RuntimeException {
        public OwnBanException() {
            super("You can't ban yourself");
        }
    }

    /** An admin tried to grant admin access to a banned user (409). */
    public static class BannedUserException extends RuntimeException {
        public BannedUserException() {
            super("A banned user can't be an admin");
        }
    }

    /** No user has this ID (404). */
    public static class UserNotFoundException extends RuntimeException {
        public UserNotFoundException() {
            super("User not found");
        }
    }
}
