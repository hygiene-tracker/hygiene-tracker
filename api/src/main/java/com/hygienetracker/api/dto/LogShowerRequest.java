package com.hygienetracker.api.dto;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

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