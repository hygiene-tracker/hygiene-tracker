package com.hygienetracker.api.controller;

import com.hygienetracker.api.dto.AdminUserPageResponse;
import com.hygienetracker.api.error.Problem;
import com.hygienetracker.api.service.AdminService;
import com.hygienetracker.api.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private static final String PATH = "/api/admin/users";
    private final AdminService adminService;
    private final UserRepository users;

    public AdminController(AdminService adminService, UserRepository users) {
        this.adminService = adminService;
        this.users = users;
    }

    @GetMapping("/users")
    public ResponseEntity<?> listUsers(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        boolean currentUserIsAdmin = users.findById(Long.valueOf(jwt.getSubject()))
                .map(user -> "ADMIN".equals(user.getRole()))
                .orElse(false);
        if (!currentUserIsAdmin) {
            return Problem.response(HttpStatus.FORBIDDEN, "You don't have permission to do that", PATH);
        }
        if (page < 0) {
            return Problem.response(HttpStatus.BAD_REQUEST, "Page must be zero or greater", PATH);
        }
        if (size < 1 || size > 100) {
            return Problem.response(HttpStatus.BAD_REQUEST, "Page size must be between 1 and 100", PATH);
        }
        AdminUserPageResponse response = adminService.listUsers(page, size, Long.valueOf(jwt.getSubject()));
        return ResponseEntity.ok(response);
    }
}
