package com.hygienetracker.api.e2e;

import java.util.Arrays;
import java.util.Map;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Test-only setup for the Playwright end-to-end test (Appendix I, 6.2). Active only with the
 * {@code e2e} profile, which only the CI e2e job and {@code compose.e2e.yml} turn on; production
 * never sets it. Refuses to start where production runs, so a mistaken profile can't open
 * {@code /api/test/token} there.
 */
@Configuration
@Profile(E2eConfig.PROFILE)
public class E2eConfig {

    /** The profile that turns this on. */
    public static final String PROFILE = "e2e";

    /**
     * Fails startup if the {@code e2e} profile is active together with {@code prod}, or on Render
     * (which sets {@code RENDER} on every service).
     */
    public E2eConfig(Environment environment) {
        check(Arrays.asList(environment.getActiveProfiles()), System.getenv());
    }

    /**
     * The startup check, separate so it can be tested without changing the real environment.
     *
     * @param activeProfiles the active Spring profiles
     * @param env            the process environment variables
     * @throws IllegalStateException if this is production
     */
    static void check(Iterable<String> activeProfiles, Map<String, String> env) {
        for (String profile : activeProfiles) {
            if ("prod".equals(profile)) {
                throw new IllegalStateException("The e2e profile must never run with the prod profile");
            }
        }
        if (env.containsKey("RENDER")) {
            throw new IllegalStateException("The e2e profile must never run on Render (production)");
        }
    }

    /**
     * Lets the e2e test call {@code /api/test/**} without a token. Ordered before the main chain
     * in {@code SecurityConfig}, and only matches these paths, so every other route keeps its rules.
     */
    @Bean
    @Order(0)
    SecurityFilterChain e2eTestEndpoints(HttpSecurity http) throws Exception {
        http
            .securityMatcher("/api/test/**")
            .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
            // No cookies or sessions here, so there is nothing for CSRF to protect.
            .csrf(csrf -> csrf.ignoringRequestMatchers("/api/test/**"))
            .cors(cors -> {})
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        return http.build();
    }
}
