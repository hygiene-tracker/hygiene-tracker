package com.hygienetracker.api.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import com.hygienetracker.api.auth.AuthUser;
import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.error.Problem.FieldError;
import com.hygienetracker.api.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Reads and updates the signed-in user's own profile: display name and preset avatar (PRD-2).
 * The rules match {@code UpdateProfileRequest} in {@code docs/openapi.yaml} and the web client's
 * {@code validateDisplayName()}, so the app and the API reject the same input.
 */
@Service
public class ProfileService {

    /** Longest display name, counted after trimming spaces from both ends. */
    public static final int DISPLAY_NAME_MAX_LENGTH = 32;

    /** The preset avatar keys a user can choose; the app has one image per key. */
    public static final Set<String> AVATAR_KEYS = Set.of(
            "avatar-1", "avatar-2", "avatar-3", "avatar-4", "avatar-5", "avatar-6");

    private final UserRepository users;

    public ProfileService(UserRepository users) {
        this.users = users;
    }

    /**
     * Returns one user's profile.
     *
     * @param userId the signed-in user's id (the JWT subject)
     * @return the profile
     * @throws UserNotFoundException if the user no longer exists (for example, deleted)
     */
    @Transactional(readOnly = true)
    public AuthUser profile(long userId) {
        return AuthUser.from(findUser(userId));
    }

    /**
     * Changes only the fields that were sent ({@code null} means "not sent"). Every field is
     * checked before anything is saved, so one invalid field means nothing changes.
     *
     * @param userId      the signed-in user's id (the JWT subject)
     * @param displayName the new display name, or {@code null} to keep the current one
     * @param avatar      the new preset avatar key, or {@code null} to keep the current one
     * @return the updated profile
     * @throws InvalidProfileException if no field was sent or a field is invalid
     * @throws UserNotFoundException   if the user no longer exists
     */
    @Transactional
    public AuthUser update(long userId, String displayName, String avatar) {
        if (displayName == null && avatar == null) {
            throw new InvalidProfileException(List.of(
                    new FieldError("body", "Send a display name, an avatar or both")));
        }

        String trimmedName = displayName == null ? null : displayName.trim();
        List<FieldError> errors = new ArrayList<>();
        if (trimmedName != null) {
            String nameError = displayNameError(trimmedName);
            if (nameError != null) {
                errors.add(new FieldError("displayName", nameError));
            }
        }
        if (avatar != null && !AVATAR_KEYS.contains(avatar)) {
            errors.add(new FieldError("avatar", "Avatar must be one of the preset avatars"));
        }
        if (!errors.isEmpty()) {
            throw new InvalidProfileException(errors);
        }

        User user = findUser(userId);
        if (trimmedName != null) {
            user.setDisplayName(trimmedName);
        }
        if (avatar != null) {
            user.setAvatar(avatar);
        }
        return AuthUser.from(user);
    }

    private static String displayNameError(String trimmedName) {
        if (trimmedName.isEmpty()) {
            return "Display name is required";
        }
        if (trimmedName.length() > DISPLAY_NAME_MAX_LENGTH) {
            return "Display name must be " + DISPLAY_NAME_MAX_LENGTH + " characters or fewer";
        }
        return null;
    }

    private User findUser(long userId) {
        return users.findById(userId).orElseThrow(UserNotFoundException::new);
    }

    /** A profile update with no fields, or with invalid fields; becomes a 400. */
    public static class InvalidProfileException extends RuntimeException {

        private final List<FieldError> errors;

        public InvalidProfileException(List<FieldError> errors) {
            super(errors.getFirst().message());
            this.errors = List.copyOf(errors);
        }

        /** One entry per invalid field, in the order they were checked. */
        public List<FieldError> errors() {
            return errors;
        }
    }

    /** The token is valid but its user no longer exists; becomes a 404. */
    public static class UserNotFoundException extends RuntimeException {

        public UserNotFoundException() {
            super("User account not found");
        }
    }
}
