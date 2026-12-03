package com.hygienetracker.api.dto;

import com.hygienetracker.api.entity.User;

public record AdminUserResponse(Long id, String displayName, String role, boolean banned) {

    public static AdminUserResponse from(User user, boolean banned) {
        return new AdminUserResponse(user.getId(), user.getDisplayName(), user.getRole(), banned);
    }
}
