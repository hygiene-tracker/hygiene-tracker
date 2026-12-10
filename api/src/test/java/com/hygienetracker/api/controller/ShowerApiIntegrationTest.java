package com.hygienetracker.api.controller;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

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
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ShowerApiIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private AppTokenService tokens;

    @Autowired
    private Clock clock;

    private final List<Long> createdUsers = new ArrayList<>();

    @BeforeEach
    void pointRestAssuredAtTheServer() {
        RestAssured.port = port;
    }

    @AfterEach
    void deleteCreatedUsers() {
        createdUsers.forEach(id -> jdbc.update(
                "DELETE FROM users WHERE id = ?", id));
    }

    @Test
    void logsShowerWithAllProductFlags() {
        long userId = createUser("all-flags@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .contentType(ContentType.JSON)
                .body("""
                        {
                            "minutes": 15,
                            "localDate": "%s",
                            "shampoo": true,
                            "conditioner": true,
                            "bodyWash": true,
                            "exfoliant": true
                        }
                        """.formatted(today()))
        .when()
                .post("/api/showers")
        .then()
                .statusCode(201)
                .contentType(ContentType.JSON)
                .header("Location", notNullValue())
                .body("shower.id", notNullValue())
                .body("shower.minutes", equalTo(15))
                .body("shower.localDate", equalTo(today().toString()))
                .body("shower.shampoo", equalTo(true))
                .body("shower.conditioner", equalTo(true))
                .body("shower.bodyWash", equalTo(true))
                .body("shower.exfoliant", equalTo(true))
                .body("stats.streak", equalTo(1))
                .body("stats.score", equalTo(10));

        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM activity_logs WHERE user_id = ?",
                Integer.class,
                userId);

        org.junit.jupiter.api.Assertions.assertEquals(1, count);
    }

    @Test
    void omittedProductFlagsDefaultToFalse() {
        long userId = createUser("default-flags@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .contentType(ContentType.JSON)
                .body("""
                        {
                            "minutes": 10,
                            "localDate": "%s"
                        }
                        """.formatted(today()))
        .when()
                .post("/api/showers")
        .then()
                .statusCode(201)
                .body("shower.shampoo", equalTo(false))
                .body("shower.conditioner", equalTo(false))
                .body("shower.bodyWash", equalTo(false))
                .body("shower.exfoliant", equalTo(false));
    }

    @Test
    void noTokenGets401() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                            "minutes": 10,
                            "localDate": "%s"
                        }
                        """.formatted(today()))
        .when()
                .post("/api/showers")
        .then()
                .statusCode(401);
    }

    @Test
    void invalidDurationGets400AndDoesNotSaveShower() {
        long userId = createUser("invalid-duration@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .contentType(ContentType.JSON)
                .body("""
                        {
                            "minutes": 121,
                            "localDate": "%s"
                        }
                        """.formatted(today()))
        .when()
                .post("/api/showers")
        .then()
                .statusCode(400)
                .contentType("application/problem+json")
                .body("detail", equalTo("Duration must be 1–120 minutes"))
                .body("errors[0].field", equalTo("minutes"))
                .body("errors[0].message", equalTo("Duration must be 1–120 minutes"));

        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM activity_logs WHERE user_id = ?",
                Integer.class,
                userId);

        org.junit.jupiter.api.Assertions.assertEquals(0, count);
    }

    @Test
    void dateOutsideAllowedWindowGets400AndDoesNotSaveShower() {
        long userId = createUser("invalid-date@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .contentType(ContentType.JSON)
                .body("""
                        {
                            "minutes": 10,
                            "localDate": "%s"
                        }
                        """.formatted(today().minusDays(2)))
        .when()
                .post("/api/showers")
        .then()
                .statusCode(400)
                .contentType("application/problem+json")
                .body("detail", equalTo("Shower date must be within one day of today"))
                .body("errors[0].field", equalTo("localDate"));

        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM activity_logs WHERE user_id = ?",
                Integer.class,
                userId);

        org.junit.jupiter.api.Assertions.assertEquals(0, count);
    }

    @Test
    void getShowersReturnsOnlyAuthenticatedUsersHistory() {
        long firstUserId = createUser("history-first@example.com");
        long secondUserId = createUser("history-second@example.com");

        logShower(firstUserId, 10);
        logShower(secondUserId, 20);

        given()
                .auth().oauth2(tokenFor(firstUserId))
        .when()
                .get("/api/showers")
        .then()
                .statusCode(200)
                .contentType(ContentType.JSON)
                .body("content.size()", equalTo(1))
                .body("content[0].minutes", equalTo(10))
                .body("totalElements", equalTo(1))
                .body("page", equalTo(0))
                .body("size", equalTo(20))
                .body("totalPages", equalTo(1));
    }

    @Test
    void getShowersReturnsNewestFirstWithPagination() {
        long userId = createUser("history-pagination@example.com");

        logShower(userId, 10);
        logShower(userId, 20);
        logShower(userId, 30);

        // First page: newest two showers.
        given()
                .auth().oauth2(tokenFor(userId))
                .queryParam("page", 0)
                .queryParam("size", 2)
        .when()
                .get("/api/showers")
        .then()
                .statusCode(200)
                .body("content.size()", equalTo(2))
                .body("content[0].minutes", equalTo(30))
                .body("content[1].minutes", equalTo(20))
                .body("page", equalTo(0))
                .body("size", equalTo(2))
                .body("totalElements", equalTo(3))
                .body("totalPages", equalTo(2));

        // Second page: the remaining shower.
        given()
                .auth().oauth2(tokenFor(userId))
                .queryParam("page", 1)
                .queryParam("size", 2)
        .when()
                .get("/api/showers")
        .then()
                .statusCode(200)
                .body("content.size()", equalTo(1))
                .body("content[0].minutes", equalTo(10))
                .body("page", equalTo(1))
                .body("size", equalTo(2))
                .body("totalElements", equalTo(3))
                .body("totalPages", equalTo(2));
    }

    @Test
    void getShowersReturnsEmptyPageWhenUserHasNoShowers() {
        long userId = createUser("empty-history@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
        .when()
                .get("/api/showers")
        .then()
                .statusCode(200)
                .body("content.size()", equalTo(0))
                .body("page", equalTo(0))
                .body("size", equalTo(20))
                .body("totalElements", equalTo(0))
                .body("totalPages", equalTo(0));
    }

    @Test
    void invalidPageGets400() {
        long userId = createUser("invalid-page@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .queryParam("page", -1)
        .when()
                .get("/api/showers")
        .then()
                .statusCode(400);
    }
    
    @Test
    void invalidPageSizeGets400() {
        long userId = createUser("invalid-size@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .queryParam("size", 101)
        .when()
                .get("/api/showers")
        .then()
                .statusCode(400);
    }
    
    @Test
    void zeroPageSizeGets400() {
        long userId = createUser("zero-size@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .queryParam("size", 0)
        .when()
                .get("/api/showers")
        .then()
                .statusCode(400);
    }

    @Test
    void getShowersWithoutTokenGets401() {
        given()
        .when()
                .get("/api/showers")
        .then()
                .statusCode(401);
    }

    @Test
    void nonNumericPageGets400() {
        long userId = createUser("non-numeric-page@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .queryParam("page", "abc")
        .when()
                .get("/api/showers")
        .then()
                .statusCode(400);
    }

    @Test
    void nonNumericPageSizeGets400() {
        long userId = createUser("non-numeric-size@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
                .queryParam("size", "abc")
        .when()
                .get("/api/showers")
        .then()
                .statusCode(400);
    }

    // GET /api/showers/{id}: PRD-4 "Given another user's shower, when I request it, then I get Not found"

    @Test
    void getShowerReturnsMyOwnShower() {
        long userId = createUser("own-shower@example.com");
        long showerId = logShower(userId, 12);

        given()
                .auth().oauth2(tokenFor(userId))
        .when()
                .get("/api/showers/{id}", showerId)
        .then()
                .statusCode(200)
                .contentType(ContentType.JSON)
                .body("id", equalTo((int) showerId))
                .body("minutes", equalTo(12))
                .body("localDate", equalTo(today().toString()));
    }

    @Test
    void anotherUsersShowerGets404AndRevealsNothing() {
        long ownerId = createUser("shower-owner@example.com");
        long otherUserId = createUser("shower-snooper@example.com");
        long ownersShowerId = logShower(ownerId, 25);

        given()
                .auth().oauth2(tokenFor(otherUserId))
        .when()
                .get("/api/showers/{id}", ownersShowerId)
        .then()
                .statusCode(404)
                .contentType("application/problem+json")
                .body("status", equalTo(404))
                .body("detail", equalTo("Not found"))
                .body("instance", equalTo("/api/showers/" + ownersShowerId))
                .body("minutes", nullValue())
                .body("localDate", nullValue());
    }

    @Test
    void showerThatDoesNotExistGets404() {
        long userId = createUser("missing-shower@example.com");

        given()
                .auth().oauth2(tokenFor(userId))
        .when()
                .get("/api/showers/{id}", Long.MAX_VALUE)
        .then()
                .statusCode(404)
                .contentType("application/problem+json")
                .body("detail", equalTo("Not found"));
    }

    @Test
    void getShowerWithoutTokenGets401() {
        given()
        .when()
                .get("/api/showers/{id}", 1)
        .then()
                .statusCode(401);
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private long createUser(String email) {
        long id = jdbc.queryForObject(
                "INSERT INTO users (email) VALUES (?) RETURNING id",
                Long.class,
                email);
        createdUsers.add(id);
        return id;
    }

    private String tokenFor(long userId) {
        return tokens.signIn(
                AuthUser.newUser(userId, "user" + userId + "@example.com"))
                .token();
    }

    private long logShower(long userId, int minutes) {
        Number id = given()
                .auth().oauth2(tokenFor(userId))
                .contentType(ContentType.JSON)
                .body("""
                        {
                                "minutes": %d,
                                "localDate": "%s"
                        }
                        """.formatted(minutes, today()))
        .when()
                .post("/api/showers")
        .then()
                .statusCode(201)
                .extract()
                .path("shower.id");

        return id.longValue();
    }
}