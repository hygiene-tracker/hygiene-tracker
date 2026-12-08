package com.hygienetracker.api.controller;

import java.util.ArrayList;
import java.util.List;

import com.hygienetracker.api.auth.AppTokenService;
import com.hygienetracker.api.auth.AuthUser;
import io.restassured.RestAssured;
import io.restassured.response.ValidatableResponse;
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
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;

/**
 * The admin endpoints end to end over HTTP (#138 and #135, PRD-7): the real security filter chain, the
 * controller, and a Testcontainers PostgreSQL. Every token here is issued with the {@code USER}
 * role, so a test passing as an admin proves the role comes from the database, not the token.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AdminApiIntegrationTest {

    private static final String PROBLEM_JSON = "application/problem+json";

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private AppTokenService tokens;

    private final List<Long> createdUsers = new ArrayList<>();

    @BeforeEach
    void pointRestAssuredAtTheServer() {
        RestAssured.port = port;
    }

    @AfterEach
    void deleteCreatedUsers() {
        createdUsers.forEach(id -> jdbc.update("DELETE FROM users WHERE id = ?", id));
    }

    // ---------------------------------------------------------------- Access

    @Test
    void noTokenGets401() {
        given()
        .when().get("/api/admin/users")
        .then().statusCode(401);
    }

    @Test
    void regularUserGets403ProblemOnEveryAdminEndpoint() {
        long user = createUser("regular@example.com", "USER");
        long other = createUser("other@example.com", "USER");

        listUsers(user).statusCode(403)
                .contentType(PROBLEM_JSON)
                .body("status", equalTo(403))
                .body("detail", equalTo("You don't have permission to do that"))
                .body("instance", equalTo("/api/admin/users"))
                .body("requestId", notNullValue());
        grant(user, other).statusCode(403);
        revoke(user, other).statusCode(403);
        ban(user, other).statusCode(403);

        assertThat(roleOf(other)).isEqualTo("USER");
        assertThat(isBanned(other)).isFalse();
    }

    @Test
    void adminRoleIsReadFromTheDatabaseNotTheToken() {
        long admin = createUser("db-admin@example.com", "ADMIN");

        // tokenFor() always puts USER in the token's roles claim.
        listUsers(admin).statusCode(200);
    }

    // ---------------------------------------------------------------- List

    @Test
    void adminSeesUsersWithRoleAndBanStatusButNeverEmails() {
        long admin = createUser("list-admin@example.com", "ADMIN");
        long banned = createUser("list-banned@example.com", "USER");
        jdbc.update("UPDATE users SET display_name = 'Soapy' WHERE id = ?", banned);
        jdbc.update("INSERT INTO bans (user_id, admin_id) VALUES (?, ?)", banned, admin);

        listUsers(admin, "?size=100").statusCode(200)
                .body("page", equalTo(0))
                .body("size", equalTo(100))
                .body("totalElements", notNullValue())
                .body("content.find { it.id == " + banned + " }.displayName", equalTo("Soapy"))
                .body("content.find { it.id == " + banned + " }.role", equalTo("USER"))
                .body("content.find { it.id == " + banned + " }.banned", equalTo(true))
                .body("content.find { it.id == " + admin + " }.role", equalTo("ADMIN"))
                .body("content.find { it.id == " + admin + " }.banned", equalTo(false))
                .body("content.collect { it.keySet() }.flatten()", not(hasItem("email")));
    }

    @Test
    void bannedFilterReturnsOnlyBannedOrOnlyNotBannedUsers() {
        long admin = createUser("filter-admin@example.com", "ADMIN");
        long banned = createUser("filter-banned@example.com", "USER");
        jdbc.update("INSERT INTO bans (user_id, admin_id) VALUES (?, ?)", banned, admin);

        listUsers(admin, "?size=100&banned=true").statusCode(200)
                .body("content.id", hasItem((int) banned))
                .body("content.id", not(hasItem((int) admin)))
                .body("content.banned", not(hasItem(false)));
        listUsers(admin, "?size=100&banned=false").statusCode(200)
                .body("content.id", hasItem((int) admin))
                .body("content.id", not(hasItem((int) banned)))
                .body("content.banned", not(hasItem(true)));
    }

    @Test
    void unbanRemovesTheBanAndTheUserIsListedAsFree() {
        long admin = createUser("unban-admin@example.com", "ADMIN");
        long banned = createUser("unban-user@example.com", "USER");
        jdbc.update("INSERT INTO bans (user_id, admin_id) VALUES (?, ?)", banned, admin);

        unban(admin, banned).statusCode(204);

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM bans WHERE user_id = ?", Integer.class, banned))
                .isZero();
        listUsers(admin, "?size=100&banned=false").statusCode(200)
                .body("content.id", hasItem((int) banned))
                .body("content.find { it.id == " + banned + " }.banned", equalTo(false));
    }

    @Test
    void unbanningAnAlreadyFreeUserIsIdempotent() {
        long admin = createUser("idempotent-unban-admin@example.com", "ADMIN");
        long user = createUser("idempotent-unban-user@example.com", "USER");

        unban(admin, user).statusCode(204);
    }

    @Test
    void unknownUserIs404ForUnban() {
        long admin = createUser("unban-missing-admin@example.com", "ADMIN");

        unban(admin, Long.MAX_VALUE).statusCode(404).contentType(PROBLEM_JSON)
                .body("detail", equalTo("User not found"));
    }

    @Test
    void pageSizeOutsideOneToOneHundredIs400() {
        long admin = createUser("paging-admin@example.com", "ADMIN");

        listUsers(admin, "?size=0").statusCode(400).contentType(PROBLEM_JSON);
        listUsers(admin, "?size=101").statusCode(400).contentType(PROBLEM_JSON);
        listUsers(admin, "?page=-1").statusCode(400).contentType(PROBLEM_JSON);
    }

    // ---------------------------------------------------------------- Grant

    @Test
    void grantingMakesTheUserAnAdminRightAway() {
        long admin = createUser("grant-admin@example.com", "ADMIN");
        long user = createUser("grant-user@example.com", "USER");
        String usersOldToken = tokenFor(user);

        grant(admin, user).statusCode(204);

        assertThat(roleOf(user)).isEqualTo("ADMIN");
        given().auth().oauth2(usersOldToken)
        .when().get("/api/admin/users")
        .then().statusCode(200);
    }

    @Test
    void grantingAnAdminAgainChangesNothing() {
        long admin = createUser("regrant-admin@example.com", "ADMIN");
        long otherAdmin = createUser("regrant-other@example.com", "ADMIN");

        grant(admin, otherAdmin).statusCode(204);

        assertThat(roleOf(otherAdmin)).isEqualTo("ADMIN");
    }

    // ---------------------------------------------------------------- Revoke

    @Test
    void revokedAdminGets403RightAwayWithTheTokenTheyAlreadyHave() {
        long admin = createUser("revoker@example.com", "ADMIN");
        long revoked = createUser("revoked@example.com", "ADMIN");
        String revokedToken = tokenFor(revoked);
        given().auth().oauth2(revokedToken).when().get("/api/admin/users").then().statusCode(200);

        revoke(admin, revoked).statusCode(204);

        assertThat(roleOf(revoked)).isEqualTo("USER");
        given().auth().oauth2(revokedToken)
        .when().get("/api/admin/users")
        .then().statusCode(403).contentType(PROBLEM_JSON);
    }

    @Test
    void revokedAdminCannotRevokeTheAdminWhoRevokedThem() {
        long first = createUser("first-admin@example.com", "ADMIN");
        long second = createUser("second-admin@example.com", "ADMIN");

        revoke(first, second).statusCode(204);
        revoke(second, first).statusCode(403);

        assertThat(roleOf(first)).isEqualTo("ADMIN");
        assertThat(roleOf(second)).isEqualTo("USER");
    }

    @Test
    void adminCannotRevokeTheirOwnRole() {
        long admin = createUser("self@example.com", "ADMIN");

        revoke(admin, admin).statusCode(409)
                .contentType(PROBLEM_JSON)
                .body("detail", equalTo("You can't revoke your own admin role"));

        assertThat(roleOf(admin)).isEqualTo("ADMIN");
    }

    @Test
    void revokingARegularUserChangesNothing() {
        long admin = createUser("norevoke-admin@example.com", "ADMIN");
        long user = createUser("norevoke-user@example.com", "USER");

        revoke(admin, user).statusCode(204);

        assertThat(roleOf(user)).isEqualTo("USER");
    }

    @Test
    void banningAnAdminDemotesThemUntilTheyAreUnbanned() {
        long admin = createUser("demoter@example.com", "ADMIN");
        long target = createUser("admin-target@example.com", "ADMIN");

        ban(admin, target).statusCode(204);

        assertThat(roleOf(target)).isEqualTo("USER");
        grant(admin, target).statusCode(409)
                .contentType(PROBLEM_JSON)
                .body("detail", equalTo("A banned user can't be an admin"));
        assertThat(roleOf(target)).isEqualTo("USER");

        unban(admin, target).statusCode(204);
        assertThat(roleOf(target)).isEqualTo("USER");
        grant(admin, target).statusCode(204);
        assertThat(roleOf(target)).isEqualTo("ADMIN");
    }

    @Test
    void unknownUserIs404ForGrantAndRevoke() {
        long admin = createUser("missing-admin@example.com", "ADMIN");
        long missing = Long.MAX_VALUE;

        grant(admin, missing).statusCode(404).contentType(PROBLEM_JSON).body("detail", equalTo("User not found"));
        revoke(admin, missing).statusCode(404).contentType(PROBLEM_JSON);
        ban(admin, missing).statusCode(404).contentType(PROBLEM_JSON);
    }

    // ---------------------------------------------------------------- Ban (#135)

    @Test
    void bannedUserLeavesTheLeaderboardButKeepsTheirAccountAndShowers() {
        long admin = createUser("ban-admin@example.com", "ADMIN");
        long banned = createUser("ban-target@example.com", "USER");
        // Two showers a day for the last 29 days: the highest score possible, so they're in the top 10.
        jdbc.update("""
                INSERT INTO activity_logs (user_id, type_id, local_date, minutes)
                SELECT ?, t.id, current_date - d, 10
                FROM activity_types t, generate_series(1, 29) d, generate_series(1, 2) twice
                WHERE t.name = 'SHOWER'""", banned);
        int showersBefore = showerCount(banned);
        String bannedToken = tokenFor(banned);
        int scoreBefore = given().auth().oauth2(bannedToken).when().get("/api/me/stats")
                .then().statusCode(200).extract().path("score");
        leaderboard(admin).body("top.userId", hasItem((int) banned));

        ban(admin, banned).statusCode(204);

        leaderboard(admin)
                .body("top.userId", not(hasItem((int) banned)))
                .body("losers.userId", not(hasItem((int) banned)));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE id = ?", Integer.class, banned)).isEqualTo(1);
        assertThat(showerCount(banned)).isEqualTo(showersBefore);
        given().auth().oauth2(bannedToken).when().get("/api/me/stats")
                .then().statusCode(200).body("score", equalTo(scoreBefore));
    }

    @Test
    void banStoresWhoBannedAndTheTrimmedReason() {
        long admin = createUser("reason-admin@example.com", "ADMIN");
        long banned = createUser("reason-target@example.com", "USER");

        ban(admin, banned, "{\"reason\": \"  spam  \"}").statusCode(204);

        assertThat(jdbc.queryForObject("SELECT admin_id FROM bans WHERE user_id = ?", Long.class, banned))
                .isEqualTo(admin);
        assertThat(jdbc.queryForObject("SELECT reason FROM bans WHERE user_id = ?", String.class, banned))
                .isEqualTo("spam");
    }

    @Test
    void banningTwiceChangesNothing() {
        long admin = createUser("twice-admin@example.com", "ADMIN");
        long banned = createUser("twice-target@example.com", "USER");

        ban(admin, banned).statusCode(204);
        ban(admin, banned, "{\"reason\": \"again\"}").statusCode(204);

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM bans WHERE user_id = ?", Integer.class, banned))
                .isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT reason FROM bans WHERE user_id = ?", String.class, banned)).isNull();
    }

    @Test
    void reasonOver200CharactersIs400AndNobodyIsBanned() {
        long admin = createUser("long-admin@example.com", "ADMIN");
        long user = createUser("long-target@example.com", "USER");

        ban(admin, user, "{\"reason\": \"" + "x".repeat(201) + "\"}").statusCode(400)
                .contentType(PROBLEM_JSON)
                .body("errors.field", hasItem("reason"));
        ban(admin, user, "{not json").statusCode(400).contentType(PROBLEM_JSON);

        assertThat(isBanned(user)).isFalse();
    }

    @Test
    void adminCannotBanThemselves() {
        long admin = createUser("self-ban@example.com", "ADMIN");

        ban(admin, admin).statusCode(409)
                .contentType(PROBLEM_JSON)
                .body("detail", equalTo("You can't ban yourself"));

        assertThat(isBanned(admin)).isFalse();
    }

    @Test
    void revokedAdminCannotBan() {
        long admin = createUser("ban-revoker@example.com", "ADMIN");
        long revoked = createUser("ban-revoked@example.com", "ADMIN");
        long user = createUser("ban-bystander@example.com", "USER");

        revoke(admin, revoked).statusCode(204);
        ban(revoked, user).statusCode(403);

        assertThat(isBanned(user)).isFalse();
    }

    // ---------------------------------------------------------------- Helpers

    private ValidatableResponse listUsers(long callerId) {
        return listUsers(callerId, "");
    }

    private ValidatableResponse listUsers(long callerId, String query) {
        return given().auth().oauth2(tokenFor(callerId))
                .when().get("/api/admin/users" + query)
                .then();
    }

    private ValidatableResponse ban(long callerId, long userId) {
        return given().auth().oauth2(tokenFor(callerId))
                .when().put("/api/admin/users/" + userId + "/ban")
                .then();
    }

    private ValidatableResponse ban(long callerId, long userId, String json) {
        return given().auth().oauth2(tokenFor(callerId)).contentType("application/json").body(json)
                .when().put("/api/admin/users/" + userId + "/ban")
                .then();
    }

    private ValidatableResponse leaderboard(long callerId) {
        return given().auth().oauth2(tokenFor(callerId))
                .when().get("/api/leaderboard")
                .then().statusCode(200);
    }

    private boolean isBanned(long userId) {
        return jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM bans WHERE user_id = ?)", Boolean.class, userId);
    }

    private int showerCount(long userId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM activity_logs WHERE user_id = ?", Integer.class, userId);
    }

    private ValidatableResponse grant(long callerId, long userId) {
        return given().auth().oauth2(tokenFor(callerId))
                .when().put("/api/admin/users/" + userId + "/admin-role")
                .then();
    }

    private ValidatableResponse revoke(long callerId, long userId) {
        return given().auth().oauth2(tokenFor(callerId))
                .when().delete("/api/admin/users/" + userId + "/admin-role")
                .then();
    }

    private ValidatableResponse unban(long callerId, long userId) {
        return given().auth().oauth2(tokenFor(callerId))
                .when().delete("/api/admin/users/" + userId + "/ban")
                .then();
    }

    private long createUser(String email, String role) {
        long id = jdbc.queryForObject(
                "INSERT INTO users (email, role) VALUES (?, ?) RETURNING id", Long.class, email, role);
        createdUsers.add(id);
        return id;
    }

    private String roleOf(long userId) {
        return jdbc.queryForObject("SELECT role FROM users WHERE id = ?", String.class, userId);
    }

    /** Always issues a token with the {@code USER} role, whatever the database says. */
    private String tokenFor(long userId) {
        return tokens.signIn(AuthUser.newUser(userId, "user" + userId + "@example.com")).token();
    }
}
