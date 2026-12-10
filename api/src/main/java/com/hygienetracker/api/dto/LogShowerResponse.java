package com.hygienetracker.api.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.hygienetracker.api.service.Stats;

/**
 * The response to {@code POST /api/showers}: the logged shower and the user's updated stats.
 *
 * @param shower the shower as saved
 * @param stats  the user's streak and score after logging it
 */
public record LogShowerResponse(
        Shower shower,
        Stats stats) {

    /** One logged shower ({@code Shower} in docs/openapi.yaml), also used by the history endpoints. */
    public record Shower(
            Long id,
            Integer minutes,
            LocalDate localDate,
            Instant loggedAt,
            boolean shampoo,
            boolean conditioner,
            boolean bodyWash,
            boolean exfoliant) {
    }
}