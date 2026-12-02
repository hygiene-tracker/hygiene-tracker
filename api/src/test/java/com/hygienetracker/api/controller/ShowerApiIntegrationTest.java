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
}