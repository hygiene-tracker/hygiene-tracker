package com.hygienetracker.api.controller;

import java.net.URI;
import java.util.List;

import com.hygienetracker.api.dto.LogShowerRequest;
import com.hygienetracker.api.dto.LogShowerResponse;
import com.hygienetracker.api.error.Problem;
import com.hygienetracker.api.service.ShowerService;
import com.hygienetracker.api.error.InvalidShowerDateException;
import jakarta.validation.Valid;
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