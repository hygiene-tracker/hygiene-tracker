package com.hygienetracker.api.e2e;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The {@code e2e} profile refuses to start where production runs. */
class E2eConfigTest {

    @Test
    void startsInCiAndLocally() {
        assertThatCode(() -> E2eConfig.check(List.of("e2e"), Map.of("CI", "true")))
                .doesNotThrowAnyException();
    }

    @Test
    void refusesToStartWithTheProdProfile() {
        assertThatThrownBy(() -> E2eConfig.check(List.of("e2e", "prod"), Map.of()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("prod");
    }

    @Test
    void refusesToStartOnRender() {
        assertThatThrownBy(() -> E2eConfig.check(List.of("e2e"), Map.of("RENDER", "true")))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Render");
    }
}
