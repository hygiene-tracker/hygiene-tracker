package com.hygienetracker.api.dto;

/** Body of {@code PUT /api/admin/users/{id}/ban}. The whole body is optional. */
public record BanRequest(String reason) {
}
