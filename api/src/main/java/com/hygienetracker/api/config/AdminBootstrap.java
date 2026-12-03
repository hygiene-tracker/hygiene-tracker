package com.hygienetracker.api.config;

import java.util.List;
import java.util.Locale;

import com.hygienetracker.api.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first admins (PRD-7). On startup, every existing user whose email is in
 * {@code app.admin-emails} (set with {@code ADMIN_EMAILS}, comma-separated) gets the {@code ADMIN}
 * role. After that, admins manage roles through {@code /api/admin/users/{id}/admin-role}. Users
 * who sign up later are promoted on the next restart. Removing an email does not demote anyone.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository users;
    private final List<String> adminEmails;

    public AdminBootstrap(UserRepository users, @Value("${app.admin-emails:}") List<String> adminEmails) {
        this.users = users;
        this.adminEmails = adminEmails;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        adminEmails.stream()
                .map(email -> email.trim().toLowerCase(Locale.ROOT))
                .filter(email -> !email.isEmpty())
                .forEach(email -> users.findByEmail(email)
                        .filter(user -> !"ADMIN".equals(user.getRole()))
                        .ifPresent(user -> {
                            user.setRole("ADMIN");
                            users.save(user);
                            log.info("Made user {} an admin from app.admin-emails", user.getId());
                        }));
    }
}
