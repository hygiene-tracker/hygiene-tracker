package com.hygienetracker.api.dto;

import java.util.List;

public record ShowerPageResponse(
        List<LogShowerResponse.Shower> content,
        int page,
        int size,
        long totalElements,
        int totalPages) {
}