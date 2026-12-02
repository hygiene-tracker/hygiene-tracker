package com.hygienetracker.api.service;

import java.util.Optional;

import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.repository.UserRepository;
import com.hygienetracker.api.service.ProfileService.InvalidProfileException;
import com.hygienetracker.api.service.ProfileService.UserNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for the profile rules with a mocked repository: no Spring context, no database. */
class ProfileServiceTest {

    private final UserRepository users = mock(UserRepository.class);
    private final ProfileService service = new ProfileService(users);

    @Test
    void displayNameOfExactly32CharactersIsAccepted() {
        User user = userWith("Old", "avatar-1");
        when(users.findById(7L)).thenReturn(Optional.of(user));

        service.update(7L, "a".repeat(32), null);

        assertThat(user.getDisplayName()).hasSize(32);
    }

    @Test
    void lengthIsCheckedAfterTrimming() {
        User user = userWith("Old", "avatar-1");
        when(users.findById(7L)).thenReturn(Optional.of(user));

        service.update(7L, "  " + "a".repeat(32) + "  ", null);

        assertThat(user.getDisplayName()).isEqualTo("a".repeat(32));
    }

    @Test
    void everyInvalidFieldIsReportedAndTheUserIsNeverLoaded() {
        assertThatThrownBy(() -> service.update(7L, "", "not-a-preset"))
                .isInstanceOfSatisfying(InvalidProfileException.class, exception -> assertThat(
                        exception.errors()).extracting("field").containsExactly("displayName", "avatar"));

        verify(users, never()).findById(7L);
    }

    @Test
    void missingUserIsUserNotFound() {
        when(users.findById(7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(7L, "Name", null))
                .isInstanceOf(UserNotFoundException.class)
                .hasMessage("User account not found");
    }

    private static User userWith(String displayName, String avatar) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", 7L);
        user.setDisplayName(displayName);
        user.setAvatar(avatar);
        return user;
    }
}
