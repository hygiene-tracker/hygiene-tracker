package com.hygienetracker.api.dto;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * The body of {@code POST /api/showers} ({@code LogShowerRequest} in docs/openapi.yaml).
 *
 * @param minutes     how long the shower took, 1 to 120
 * @param localDate   the day of the shower in the user's time zone, within one day of today
 * @param shampoo     whether shampoo was used; {@code false} if left out
 * @param conditioner whether conditioner was used; {@code false} if left out
 * @param bodyWash    whether body wash was used; {@code false} if left out
 * @param exfoliant   whether exfoliant was used; {@code false} if left out
 */
public record LogShowerRequest(
        @NotNull(message = "Duration must be 1–120 minutes")
        @Min(value = 1, message = "Duration must be 1–120 minutes")
        @Max(value = 120, message = "Duration must be 1–120 minutes")
        Integer minutes,

        @NotNull(message = "Shower date is required")
        LocalDate localDate,

        @JsonProperty(defaultValue = "false")
        Boolean shampoo,

        @JsonProperty(defaultValue = "false")
        Boolean conditioner,

        @JsonProperty(defaultValue = "false")
        Boolean bodyWash,

        @JsonProperty(defaultValue = "false")
        Boolean exfoliant) {
}