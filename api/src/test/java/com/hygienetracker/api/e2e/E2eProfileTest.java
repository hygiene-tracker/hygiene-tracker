package com.hygienetracker.api.e2e;

import io.restassured.RestAssured;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;

/** With the {@code e2e} profile (CI's e2e job only), the test endpoint signs in test accounts only. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles(E2eConfig.PROFILE)
class E2eProfileTest {

    private static final String EMAIL = "playwright@example.test";

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbc;

    @BeforeEach
    void pointRestAssuredAtTheServer() {
        RestAssured.port = port;
    }

    @AfterEach
    void deleteTestUser() {
        jdbc.update("DELETE FROM users WHERE email = ?", EMAIL);
    }

    @Test
    void testAccountGetsATokenThatWorksOnTheApi() {
        String token = given()
                .queryParam("email", EMAIL)
        .when()
                .post("/api/test/token")
        .then()
                .statusCode(200)
                .body("tokenType", equalTo("Bearer"))
                .body("user.email", equalTo(EMAIL))
                .body("user.role", equalTo("USER"))
                .body("user.createdAt", notNullValue())
                .extract()
                .path("token");

        given()
                .auth().oauth2(token)
        .when()
                .get("/api/me")
        .then()
                .statusCode(200)
                .body("email", equalTo(EMAIL));
    }

    @Test
    void signingInAgainReusesTheSameUser() {
        Number first = given().queryParam("email", EMAIL).post("/api/test/token").path("user.id");
        Number second = given().queryParam("email", EMAIL).post("/api/test/token").path("user.id");

        org.assertj.core.api.Assertions.assertThat(second.longValue()).isEqualTo(first.longValue());
    }

    @Test
    void realEmailsAreRejected() {
        given()
                .queryParam("email", "someone@gmail.com")
        .when()
                .post("/api/test/token")
        .then()
                .statusCode(400)
                .contentType("application/problem+json");

        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM users WHERE email = 'someone@gmail.com'", Integer.class);
        org.assertj.core.api.Assertions.assertThat(count).isZero();
    }
}
