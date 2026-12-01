package com.hygienetracker.api.controller;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.hygienetracker.api.auth.AppTokenService;
import com.hygienetracker.api.auth.AuthUser;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;

import static io.restassured.RestAssured.given;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;

/**
 * {@code GET /api/me} and {@code PATCH /api/me} end to end over HTTP: the real security filter
 * chain, controller, service and a Testcontainers PostgreSQL with the Flyway schema (#96, PRD-2).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ProfileApiIntegrationTest {

    private static final String PROBLEM_JSON = "application/problem+json";

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private AppTokenService tokens;

    /** Users created by a test, deleted afterwards. */
    private final List<Long> createdUsers = new ArrayList<>();

    @BeforeEach
    void pointRestAssuredAtTheServer() {
        RestAssured.port = port;
    }

    @AfterEach
    void deleteCreatedUsers() {
        createdUsers.forEach(id -> jdbc.update("DELETE FROM users WHERE id = ?", id));
    }

    @Test
    void newUserHasNoDisplayNameOrAvatar() {
        long userId = createUser("new@example.com");

        given().auth().oauth2(tokenFor(userId))
        .when().get("/api/me")
        .then()
                .statusCode(200)
                .contentType(ContentType.JSON)
                .body("id", equalTo((int) userId))
                .body("email", equalTo("new@example.com"))
                .body("displayName", nullValue())
                .body("avatar", nullValue())
                .body("role", equalTo("USER"))
                .body("createdAt", notNullValue());
    }

    @Test
    void savedDisplayNameAndAvatarAreStoredAndReturnedInMyProfile() {
        long userId = createUser("save@example.com");

        patch(userId, Map.of("displayName", "  Fresh Prince  ", "avatar", "avatar-2"))
                .statusCode(200)
                .body("displayName", equalTo("Fresh Prince"))
                .body("avatar", equalTo("avatar-2"));

        given().auth().oauth2(tokenFor(userId))
        .when().get("/api/me")
        .then()
                .statusCode(200)
                .body("displayName", equalTo("Fresh Prince"))
                .body("avatar", equalTo("avatar-2"));
    }

    @Test
    void onlyTheFieldsSentAreChanged() {
        long userId = createUser("partial@example.com", "Original Name", "avatar-1");

        patch(userId, Map.of("avatar", "avatar-3"))
                .statusCode(200)
                .body("displayName", equalTo("Original Name"))
                .body("avatar", equalTo("avatar-3"));
    }

    @Test
    void blankDisplayNameIs400WithDisplayNameIsRequired() {
        long userId = createUser("blank@example.com", "Original Name", "avatar-1");

        patch(userId, Map.of("displayName", "   "))
                .statusCode(400)
                .contentType(PROBLEM_JSON)
                .body("status", equalTo(400))
                .body("detail", equalTo("Display name is required"))
                .body("instance", equalTo("/api/me"))
                .body("requestId", notNullValue())
                .body("errors[0].field", equalTo("displayName"))
                .body("errors[0].message", equalTo("Display name is required"));

        assertProfileUnchanged(userId, "Original Name", "avatar-1");
    }

    @Test
    void displayNameOver32CharactersIs400AndNothingChanges() {
        long userId = createUser("long@example.com", "Original Name", "avatar-1");

        patch(userId, Map.of("displayName", "a".repeat(33), "avatar", "avatar-4"))
                .statusCode(400)
                .contentType(PROBLEM_JSON)
                .body("detail", equalTo("Display name must be 32 characters or fewer"));

        assertProfileUnchanged(userId, "Original Name", "avatar-1");
    }

    @Test
    void avatarThatIsNotAPresetIs400AndNothingChanges() {
        long userId = createUser("avatar@example.com", "Original Name", "avatar-1");

        patch(userId, Map.of("displayName", "New Name", "avatar", "my-selfie.png"))
                .statusCode(400)
                .contentType(PROBLEM_JSON)
                .body("detail", equalTo("Avatar must be one of the preset avatars"))
                .body("errors[0].field", equalTo("avatar"));

        assertProfileUnchanged(userId, "Original Name", "avatar-1");
    }

    @Test
    void emptyBodyIs400() {
        long userId = createUser("empty@example.com");

        patch(userId, Map.of())
                .statusCode(400)
                .contentType(PROBLEM_JSON)
                .body("detail", equalTo("Send a display name, an avatar or both"));
    }

    @Test
    void malformedJsonIs400Problem() {
        long userId = createUser("malformed@example.com");

        given().auth().oauth2(tokenFor(userId))
                .contentType(ContentType.JSON)
                .body("{not json")
        .when().patch("/api/me")
        .then()
                .statusCode(400)
                .contentType(PROBLEM_JSON)
                .body("detail", equalTo("Request body must be valid JSON"));
    }

    @Test
    void updatingMyProfileNeverChangesAnotherUser() {
        long me = createUser("me@example.com");
        long someoneElse = createUser("someone-else@example.com", "Their Name", "avatar-5");

        patch(me, Map.of("displayName", "My Name", "avatar", "avatar-6")).statusCode(200);

        assertProfileUnchanged(someoneElse, "Their Name", "avatar-5");
    }

    @Test
    void deletedUserWithAStillValidTokenGets404() {
        long userId = createUser("deleted@example.com");
        String token = tokenFor(userId);
        jdbc.update("DELETE FROM users WHERE id = ?", userId);

        given().auth().oauth2(token)
        .when().get("/api/me")
        .then()
                .statusCode(404)
                .contentType(PROBLEM_JSON)
                .body("detail", equalTo("User account not found"));
    }

    @Test
    void noTokenGets401() {
        given().when().get("/api/me").then().statusCode(401);

        given().contentType(ContentType.JSON).body(Map.of("displayName", "Anyone"))
        .when().patch("/api/me")
        .then().statusCode(401);
    }

    private io.restassured.response.ValidatableResponse patch(long userId, Map<String, String> body) {
        return given().auth().oauth2(tokenFor(userId))
                .contentType(ContentType.JSON)
                .body(body)
        .when().patch("/api/me")
        .then();
    }

    private void assertProfileUnchanged(long userId, String displayName, String avatar) {
        Map<String, Object> row = jdbc.queryForMap(
                "SELECT display_name, avatar FROM users WHERE id = ?", userId);
        assertThat(row.get("display_name")).isEqualTo(displayName);
        assertThat(row.get("avatar")).isEqualTo(avatar);
    }

    private long createUser(String email) {
        return createUser(email, null, null);
    }

    private long createUser(String email, String displayName, String avatar) {
        long id = jdbc.queryForObject(
                "INSERT INTO users (email, display_name, avatar) VALUES (?, ?, ?) RETURNING id",
                Long.class, email, displayName, avatar);
        createdUsers.add(id);
        return id;
    }

    private String tokenFor(long userId) {
        return tokens.signIn(AuthUser.newUser(userId, "user" + userId + "@example.com")).token();
    }
}
