package com.hygienetracker.api.dto;

import java.util.List;

/** One page of the admin user list ({@code AdminUserPage} in docs/openapi.yaml). */
public record AdminUserPage(List<AdminUser> content, int page, int size, long totalElements, int totalPages) {}
