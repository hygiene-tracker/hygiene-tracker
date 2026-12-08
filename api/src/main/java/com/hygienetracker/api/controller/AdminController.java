package com.hygienetracker.api.controller;

import java.util.List;

import com.hygienetracker.api.dto.AdminUserPage;
import com.hygienetracker.api.dto.BanRequest;
import com.hygienetracker.api.error.Problem;
import com.hygienetracker.api.service.AdminService;
import com.hygienetracker.api.service.AdminService.BannedUserException;
import com.hygienetracker.api.service.AdminService.OwnBanException;
import com.hygienetracker.api.service.AdminService.OwnRoleException;
import com.hygienetracker.api.service.AdminService.UserNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin-only endpoints (PRD-7, #138). {@code SecurityConfig} lets only users whose role in the
 * database is {@code ADMIN} reach them; everyone else gets 403.
 */
@RestController
@RequestMapping("/api/admin/users")
public class AdminController {

    private static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_REASON_LENGTH = 200;

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    /** {@code GET /api/admin/users}: one page of users with their role and ban status, never emails. */
    @GetMapping
    public ResponseEntity<?> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Boolean banned,
            HttpServletRequest request) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            return Problem.response(HttpStatus.BAD_REQUEST,
                    "page must be 0 or more and size must be 1–" + MAX_PAGE_SIZE, request.getRequestURI());
        }
        AdminUserPage users = adminService.listUsers(page, size, banned);
        return ResponseEntity.ok(users);
    }

    /** {@code PUT /api/admin/users/{id}/admin-role}: makes the user an admin (204). */
    @PutMapping("/{id}/admin-role")
    public ResponseEntity<Void> grantAdmin(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        adminService.grantAdmin(userId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    /** {@code DELETE /api/admin/users/{id}/admin-role}: makes an admin a regular user (204). */
    @DeleteMapping("/{id}/admin-role")
    public ResponseEntity<Void> revokeAdmin(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        adminService.revokeAdmin(userId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    /** {@code DELETE /api/admin/users/{id}/ban}: removes the user's current ban (204). */
    @DeleteMapping("/{id}/ban")
    public ResponseEntity<Void> unbanUser(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        adminService.unbanUser(userId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    /**
     * {@code PUT /api/admin/users/{id}/ban}: bans the user, hiding them from the leaderboard (204).
     * The body and its {@code reason} are optional; a blank reason is stored as none.
     */
    @PutMapping("/{id}/ban")
    public ResponseEntity<?> ban(
            @PathVariable long id,
            @RequestBody(required = false) BanRequest body,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        String reason = body == null || body.reason() == null || body.reason().isBlank()
                ? null
                : body.reason().strip();
        if (reason != null && reason.length() > MAX_REASON_LENGTH) {
            return Problem.validation(
                    List.of(new Problem.FieldError("reason", "Reason must be " + MAX_REASON_LENGTH + " characters or fewer")),
                    request.getRequestURI());
        }
        adminService.ban(userId(jwt), id, reason);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(OwnRoleException.class)
    ResponseEntity<Problem> ownRole(OwnRoleException exception, HttpServletRequest request) {
        return Problem.response(HttpStatus.CONFLICT, exception.getMessage(), request.getRequestURI());
    }

    @ExceptionHandler(OwnBanException.class)
    ResponseEntity<Problem> ownBan(OwnBanException exception, HttpServletRequest request) {
        return Problem.response(HttpStatus.CONFLICT, exception.getMessage(), request.getRequestURI());
    }

    @ExceptionHandler(BannedUserException.class)
    ResponseEntity<Problem> bannedUser(BannedUserException exception, HttpServletRequest request) {
        return Problem.response(HttpStatus.CONFLICT, exception.getMessage(), request.getRequestURI());
    }

    /** A malformed JSON body is a 400 Problem, not Spring's default error page. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Problem> unreadableBody(HttpMessageNotReadableException exception, HttpServletRequest request) {
        return Problem.response(HttpStatus.BAD_REQUEST, "Request body must be valid JSON", request.getRequestURI());
    }

    @ExceptionHandler(UserNotFoundException.class)
    ResponseEntity<Problem> userNotFound(UserNotFoundException exception, HttpServletRequest request) {
        return Problem.response(HttpStatus.NOT_FOUND, exception.getMessage(), request.getRequestURI());
    }

    private static long userId(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }
}
