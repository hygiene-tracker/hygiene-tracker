package com.hygienetracker.api.e2e;

import io.restassured.RestAssured;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationContext;

import static io.restassured.RestAssured.given;
import static org.assertj.core.api.Assertions.assertThat;

/**
 * Without the {@code e2e} profile (as in production), the test sign-in endpoint and its security
 * rule don't exist, so nobody can get a token without signing in with GitHub or Google.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class E2eProfileAbsentTest {

    @Autowired
    private ApplicationContext context;

    @LocalServerPort
    private int port;

    @Test
    void testOnlyBeansAreNotInTheDefaultContext() {
        assertThat(context.getEnvironment().getActiveProfiles()).doesNotContain(E2eConfig.PROFILE);
        assertThat(context.getBeanNamesForType(E2eTokenController.class)).isEmpty();
        assertThat(context.getBeanNamesForType(E2eConfig.class)).isEmpty();
    }

    @Test
    void testTokenEndpointIsNotReachable() {
        RestAssured.port = port;

        given()
                .queryParam("email", "someone@example.test")
        .when()
                .post("/api/test/token")
        .then()
                .statusCode(401);
    }
}
