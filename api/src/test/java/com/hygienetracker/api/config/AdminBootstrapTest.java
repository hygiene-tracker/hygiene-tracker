package com.hygienetracker.api.config;

import java.util.List;
import java.util.Optional;

import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.repository.UserRepository;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/** How {@link AdminBootstrap} makes the first admins from {@code app.admin-emails} (#138). */
class AdminBootstrapTest {

    private final UserRepository users = mock(UserRepository.class);

    @Test
    void listedUsersBecomeAdminsMatchingEmailsCaseInsensitively() {
        User user = user("first@example.com", "USER");
        given(users.findByEmail("first@example.com")).willReturn(Optional.of(user));

        new AdminBootstrap(users, List.of("  First@Example.com ")).run(null);

        assertThat(user.getRole()).isEqualTo("ADMIN");
        verify(users).save(user);
    }

    @Test
    void unknownEmailsAndBlankEntriesAreIgnored() {
        given(users.findByEmail(anyString())).willReturn(Optional.empty());

        new AdminBootstrap(users, List.of("nobody@example.com", " ")).run(null);

        verify(users).findByEmail("nobody@example.com");
        verify(users, never()).save(any());
    }

    @Test
    void existingAdminsAreNotSavedAgain() {
        User admin = user("admin@example.com", "ADMIN");
        given(users.findByEmail("admin@example.com")).willReturn(Optional.of(admin));

        new AdminBootstrap(users, List.of("admin@example.com")).run(null);

        verify(users, never()).save(any());
    }

    @Test
    void anEmptyListChangesNothing() {
        new AdminBootstrap(users, List.of()).run(null);

        verify(users, never()).findByEmail(anyString());
    }

    private static User user(String email, String role) {
        User user = new User();
        user.setEmail(email);
        user.setRole(role);
        return user;
    }
}
