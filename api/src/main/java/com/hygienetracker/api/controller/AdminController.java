package com.hygienetracker.api.controller;

import com.hygienetracker.api.dto.AdminUserPageResponse;
import com.hygienetracker.api.error.Problem;
import com.hygienetracker.api.service.AdminService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private static final String PATH = "/api/admin/users";
    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/users")
    public ResponseEntity<?> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        if (page < 0) {
            return Problem.response(HttpStatus.BAD_REQUEST, "Page must be zero or greater", PATH);
        }
        if (size < 1 || size > 100) {
            return Problem.response(HttpStatus.BAD_REQUEST, "Page size must be between 1 and 100", PATH);
        }
        AdminUserPageResponse response = adminService.listUsers(page, size);
        return ResponseEntity.ok(response);
    }
}
