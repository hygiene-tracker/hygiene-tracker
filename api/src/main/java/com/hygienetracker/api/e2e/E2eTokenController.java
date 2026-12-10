package com.hygienetracker.api.e2e;

import com.hygienetracker.api.auth.AppTokenService;
import com.hygienetracker.api.auth.AuthResponse;
import com.hygienetracker.api.auth.AuthUser;
import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.error.Problem;
import com.hygienetracker.api.repository.UserRepository;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * {@code POST /api/test/token}: signs the Playwright test in without GitHub or Google, which can't
 * be automated (Appendix I, 6.2). Returns the same sign-in response and JWT as the real sign-in
 * endpoints. Exists only with the {@code e2e} profile; a test proves it is absent otherwise.
 */
@RestController
@Profile(E2eConfig.PROFILE)
@RequestMapping("/api/test")
public class E2eTokenController {

    /** Only throwaway test accounts: a real user's email can never get a token here. */
    static final String TEST_EMAIL_DOMAIN = "@example.test";

    private final UserRepository users;
    private final AppTokenService tokens;

    public E2eTokenController(UserRepository users, AppTokenService tokens) {
        this.users = users;
        this.tokens = tokens;
    }

    /**
     * Signs in as the test user with this email, creating the user the first time.
     *
     * @param email an address ending in {@code @example.test}
     * @return 200 with the sign-in response, or 400 for any other email
     */
    @PostMapping("/token")
    public ResponseEntity<?> tokenFor(@RequestParam String email) {
        if (!email.endsWith(TEST_EMAIL_DOMAIN)) {
            return Problem.response(
                    HttpStatus.BAD_REQUEST,
                    "Only " + TEST_EMAIL_DOMAIN + " test accounts can sign in here",
                    "/api/test/token");
        }

        User user = users.findByEmail(email).orElseGet(() -> {
            User created = new User();
            created.setEmail(email);
            return users.saveAndFlush(created);
        });
        AuthResponse response = tokens.signIn(AuthUser.from(users.findById(user.getId()).orElseThrow()));
        return ResponseEntity.ok(response);
    }
}
