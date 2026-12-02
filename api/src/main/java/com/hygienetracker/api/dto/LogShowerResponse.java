
package com.hygienetracker.api.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.hygienetracker.api.service.Stats;

public record LogShowerResponse(
        Shower shower,
        Stats stats) {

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
