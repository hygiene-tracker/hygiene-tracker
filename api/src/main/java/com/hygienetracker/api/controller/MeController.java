package com.hygienetracker.api.controller;

import com.hygienetracker.api.auth.AuthUser;
import com.hygienetracker.api.error.Problem;
import com.hygienetracker.api.service.ProfileService;
import com.hygienetracker.api.service.ProfileService.InvalidProfileException;
import com.hygienetracker.api.service.ProfileService.UserNotFoundException;
import com.hygienetracker.api.service.Stats;
import com.hygienetracker.api.service.StatsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints about the signed-in user ({@code /api/me} in {@code docs/openapi.yaml}). The user is
 * always the JWT's subject, never an id from the request, so a user can only read or change their
 * own data. Requests without a valid token get 401 from {@code SecurityConfig} before reaching here.
 */
@RestController
@RequestMapping("/api/me")
public class MeController {

    private static final String PATH = "/api/me";

    private final StatsService statsService;
    private final ProfileService profileService;

    public MeController(StatsService statsService, ProfileService profileService) {
        this.statsService = statsService;
        this.profileService = profileService;
    }

    /**
     * {@code GET /api/me}: the signed-in user's own profile.
     *
     * @param jwt the signed-in user's token; its subject is their user id
     * @return the profile
     */
    @GetMapping
    public AuthUser myProfile(@AuthenticationPrincipal Jwt jwt) {
        return profileService.profile(userId(jwt));
    }

    /**
     * {@code PATCH /api/me}: changes the display name, the avatar or both (PRD-2). Fields left out
     * of the body keep their current value.
     *
     * @param jwt     the signed-in user's token; its subject is their user id
     * @param request the fields to change
     * @return the updated profile
     */
    @PatchMapping
    public AuthUser updateMyProfile(
            @AuthenticationPrincipal Jwt jwt, @RequestBody UpdateProfileRequest request) {
        return profileService.update(userId(jwt), request.displayName(), request.avatar());
    }

    /**
     * {@code GET /api/me/stats}: the signed-in user's streak, score and missed days (PRD-5).
     *
     * @param jwt the signed-in user's token; its subject is their user id
     * @return the user's stats
     */
    @GetMapping("/stats")
    public Stats myStats(@AuthenticationPrincipal Jwt jwt) {
        return statsService.statsFor(userId(jwt));
    }

    @ExceptionHandler(InvalidProfileException.class)
    ResponseEntity<Problem> invalidProfile(InvalidProfileException exception) {
        return Problem.validation(exception.errors(), PATH);
    }

    /**
     * Normally unreachable: {@code JwtConfig} already rejects tokens of deleted users with 401.
     * Kept for the rare case where the account is deleted while this request is running.
     */
    @ExceptionHandler(UserNotFoundException.class)
    ResponseEntity<Problem> userNotFound(UserNotFoundException exception) {
        return Problem.response(HttpStatus.NOT_FOUND, exception.getMessage(), PATH);
    }

    /** A missing or malformed JSON body is a 400 Problem, not Spring's default error page. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Problem> unreadableBody(HttpMessageNotReadableException exception) {
        return Problem.response(HttpStatus.BAD_REQUEST, "Request body must be valid JSON", PATH);
    }

    private static long userId(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    /**
     * The body of {@code PATCH /api/me} ({@code UpdateProfileRequest} in the contract).
     *
     * @param displayName the new display name, or {@code null} if not sent
     * @param avatar      the new preset avatar key, or {@code null} if not sent
     */
    public record UpdateProfileRequest(String displayName, String avatar) {}
}
