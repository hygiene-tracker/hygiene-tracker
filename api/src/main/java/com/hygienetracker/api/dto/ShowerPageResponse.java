package com.hygienetracker.api.dto;

import java.util.List;

/**
 * One page of showers from {@code GET /api/showers} ({@code ShowerPage} in docs/openapi.yaml).
 *
 * @param content       the showers on this page, newest first
 * @param page          this page's number, starting at 0
 * @param size          the requested page size
 * @param totalElements how many showers the user has in all
 * @param totalPages    how many pages there are
 */
public record ShowerPageResponse(
        List<LogShowerResponse.Shower> content,
        int page,
        int size,
        long totalElements,
        int totalPages) {
}