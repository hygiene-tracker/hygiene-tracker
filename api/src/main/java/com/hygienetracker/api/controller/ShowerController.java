package com.hygienetracker.api.controller;

import java.net.URI;
import java.util.List;

import com.hygienetracker.api.dto.LogShowerRequest;
import com.hygienetracker.api.dto.LogShowerResponse;
import com.hygienetracker.api.error.Problem;
import com.hygienetracker.api.service.ShowerService;
import com.hygienetracker.api.error.InvalidShowerDateException;
import jakarta.validation.Valid;
import com.hygienetracker.api.dto.ShowerPageResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/showers")
public class ShowerController {

    private static final String PATH = "/api/showers";

    private final ShowerService showerService;

    public ShowerController(ShowerService showerService) {
        this.showerService = showerService;
    }

    @GetMapping
    public ResponseEntity<?> getMyShowers(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        if (page < 0) {
            return Problem.response(
                    HttpStatus.BAD_REQUEST,
                    "Page must be zero or greater",
                    PATH);
        }

        if (size < 1 || size > 100) {
            return Problem.response(
                    HttpStatus.BAD_REQUEST,
                    "Page size must be between 1 and 100",
                    PATH);
        }

        Long userId = Long.valueOf(jwt.getSubject());

        ShowerPageResponse response = showerService.getMyShowers(
                userId,
                page,
                size);

        return ResponseEntity.ok(response);
    }

    /**
     * {@code GET /api/showers/{id}}: one of the signed-in user's showers. Another user's shower
     * returns 404, the same as one that doesn't exist (PRD-4).
     *
     * @param id  the shower's ID
     * @param jwt the signed-in user's token; its subject is their user id
     * @return 200 with the shower, or 404 as a {@link Problem}
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getMyShower(
            @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt) {

        long userId = Long.parseLong(jwt.getSubject());

        return showerService.getMyShower(userId, id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> Problem.response(
                        HttpStatus.NOT_FOUND,
                        "Not found",
                        PATH + "/" + id));
    }

    @PostMapping
    public ResponseEntity<?> logShower(
            @Valid @RequestBody LogShowerRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        try {
            Long userId = Long.valueOf(jwt.getSubject());

            LogShowerResponse response = showerService.logShower(userId, request);

            URI location = URI.create(PATH + "/" + response.shower().id());

            return ResponseEntity
                    .created(location)
                    .body(response);

        } catch (IllegalArgumentException exception) {
            return Problem.response(
                    HttpStatus.BAD_REQUEST,
                    exception.getMessage(),
                    PATH);
        }
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Problem> handleValidation(
            MethodArgumentNotValidException exception) {

        List<Problem.FieldError> errors = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(error -> new Problem.FieldError(
                        error.getField(),
                        error.getDefaultMessage()))
                .toList();

        String detail = errors.isEmpty()
                ? "Invalid request"
                : errors.get(0).message();

        return Problem.validationResponse(detail, PATH, errors);
    }

    @ExceptionHandler(InvalidShowerDateException.class)
    public ResponseEntity<Problem> handleInvalidShowerDate(
            InvalidShowerDateException exception) {

        List<Problem.FieldError> errors = List.of(
            new Problem.FieldError("localDate", exception.getMessage()));

        return Problem.validationResponse(
            exception.getMessage(),
            PATH,
            errors);
    }
}