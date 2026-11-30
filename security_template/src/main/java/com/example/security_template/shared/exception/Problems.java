package com.example.security_template.shared.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.net.URI;
import java.util.LinkedHashMap;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@Slf4j
@RestControllerAdvice
@lombok.RequiredArgsConstructor
public class Problems {
    private final com.example.security_template.audit.AuditEvents audit;

    public static ProblemDetail problem(
            HttpStatus status, String code, String detail, HttpServletRequest request) {
        var problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setInstance(URI.create(request.getRequestURI()));
        problem.setProperty("code", code);
        problem.setProperty("traceId", MDC.get("traceId"));
        return problem;
    }

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ProblemDetail> api(ApiException failure, HttpServletRequest request) {
        var response =
                ResponseEntity.status(failure.getStatus())
                        .contentType(MediaType.APPLICATION_PROBLEM_JSON);
        if (failure.getRetryAfter() != null) {
            response.header(HttpHeaders.RETRY_AFTER, failure.getRetryAfter().toString());
        }
        return response.body(
                problem(failure.getStatus(), failure.getCode(), failure.getMessage(), request));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail validation(MethodArgumentNotValidException failure, HttpServletRequest request) {
        var errors = new LinkedHashMap<String, String>();
        failure.getBindingResult()
                .getFieldErrors()
                .forEach(error -> errors.putIfAbsent(error.getField(), error.getDefaultMessage()));
        var problem =
                problem(
                        HttpStatus.BAD_REQUEST,
                        "VALIDATION_ERROR",
                        "One or more fields are invalid",
                        request);
        problem.setProperty("errors", errors);
        return problem;
    }

    @ExceptionHandler({
        HttpMessageNotReadableException.class,
        MethodArgumentTypeMismatchException.class,
        ConstraintViolationException.class,
        HandlerMethodValidationException.class
    })
    ProblemDetail invalid(HttpServletRequest request) {
        return problem(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "Request is invalid", request);
    }

    @ExceptionHandler({
        DataIntegrityViolationException.class,
        OptimisticLockingFailureException.class
    })
    ProblemDetail conflict(HttpServletRequest request) {
        return problem(
                HttpStatus.CONFLICT,
                "CONFLICT",
                "The operation conflicts with existing data",
                request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    ProblemDetail denied(HttpServletRequest request) {
        Long actor = null;
        if (request.getUserPrincipal()
                instanceof
                org.springframework.security.oauth2.server.resource.authentication
                                .JwtAuthenticationToken
                        jwt) {
            actor = Long.valueOf(jwt.getName());
        }
        try {
            audit.denied(actor, request);
        } catch (org.springframework.dao.DataAccessException failure) {
            log.error("Access denial audit failed with {}", failure.getClass().getSimpleName());
        }
        return problem(HttpStatus.FORBIDDEN, "ACCESS_DENIED", "Access denied", request);
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail unexpected(Exception failure, HttpServletRequest request) {
        if (failure instanceof org.springframework.web.ErrorResponse error) {
            var status = HttpStatus.resolve(error.getStatusCode().value());
            if (status != null && status.is4xxClientError()) {
                return problem(status, status.name(), status.getReasonPhrase(), request);
            }
        }
        log.error("Request failed with {}", failure.getClass().getSimpleName());
        return problem(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_ERROR",
                "Unexpected server error",
                request);
    }
}
