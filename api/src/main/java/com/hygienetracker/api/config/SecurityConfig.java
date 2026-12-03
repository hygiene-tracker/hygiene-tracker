package com.hygienetracker.api.config;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

import com.hygienetracker.api.error.Problem;
import com.hygienetracker.api.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.json.JsonMapper;

/**
 * The API is an OAuth2 Resource Server: every endpoint needs the API's own JWT (checked by the
 * decoder in {@link JwtConfig}) except sign-in, health checks and the API docs. {@code /api/admin/**}
 * also needs the {@code ADMIN} role, read from the database on every request (PRD-7). Bearer tokens
 * only, so there are no sessions and no CSRF. Importing this class also brings in {@link JwtConfig}, so
 * web-layer tests that {@code @Import(SecurityConfig.class)} get the token decoder too.
 */
@Configuration
@Import(JwtConfig.class)
public class SecurityConfig {

    private static final String ROLE_PREFIX = "ROLE_";
    private static final JsonMapper JSON = JsonMapper.builder().build();

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, UserRepository users) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                    "/api/health",
                    "/actuator/health",
                    "/actuator/health/**",
                    "/swagger-ui.html",
                    "/swagger-ui/**",
                    "/v3/api-docs/**"
                ).permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .csrf(csrf -> csrf.disable())
            .cors(cors -> {})
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())
            .exceptionHandling(exceptions -> exceptions.accessDeniedHandler(forbiddenProblem()))
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(databaseRolesConverter(users)))
                .accessDeniedHandler(forbiddenProblem()));

        return http.build();
    }

    /**
     * Gives the request the role stored in the database for the token's user, not the {@code roles}
     * claim in the token. A revoked admin's token is up to an hour old, so trusting the claim would
     * let them keep admin access until it expires; reading the database makes revoking immediate.
     */
    static JwtAuthenticationConverter databaseRolesConverter(UserRepository users) {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            try {
                return users.findById(Long.valueOf(jwt.getSubject()))
                        .map(user -> List.<GrantedAuthority>of(new SimpleGrantedAuthority(ROLE_PREFIX + user.getRole())))
                        .orElse(List.<GrantedAuthority>of());
            } catch (NumberFormatException exception) {
                return List.<GrantedAuthority>of();
            }
        });
        return converter;
    }

    /** A signed-in user without the needed role gets a 403 Problem (docs/error-model.md), not an empty body. */
    private static AccessDeniedHandler forbiddenProblem() {
        return (request, response, exception) -> {
            HttpStatus status = HttpStatus.FORBIDDEN;
            Problem problem = new Problem(
                    "about:blank",
                    status.getReasonPhrase(),
                    status.value(),
                    "You don't have permission to do that",
                    request.getRequestURI(),
                    UUID.randomUUID().toString(),
                    null);
            response.setStatus(status.value());
            response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write(JSON.writeValueAsString(problem));
        };
    }

    /**
     * Browsers only let the web client call the API from the origins listed in
     * {@code app.cors.allowed-origins} (comma-separated; set with CORS_ALLOWED_ORIGINS).
     */
    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins}") List<String> allowedOrigins) {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(List.of(
                HttpMethod.GET.name(),
                HttpMethod.POST.name(),
                HttpMethod.PUT.name(),
                HttpMethod.PATCH.name(),
                HttpMethod.DELETE.name(),
                HttpMethod.OPTIONS.name()));
        configuration.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
