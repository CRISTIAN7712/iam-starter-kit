package com.example.security_template.shared.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public final class ApiException extends RuntimeException {
    private final HttpStatus status;
    private final String code;
    private final Long retryAfter;

    public ApiException(HttpStatus status, String code, String message) {
        this(status, code, message, null);
    }

    private ApiException(HttpStatus status, String code, String message, Long retryAfter) {
        super(message);
        this.status = status;
        this.code = code;
        this.retryAfter = retryAfter;
    }

    public static ApiException invalidCredentials() {
        return new ApiException(
                HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Authentication failed");
    }

    public static ApiException invalidToken() {
        return new ApiException(
                HttpStatus.UNAUTHORIZED, "INVALID_TOKEN", "Token is invalid or expired");
    }

    public static ApiException invalid(String detail) {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", detail);
    }

    public static ApiException conflict(String detail) {
        return new ApiException(HttpStatus.CONFLICT, "CONFLICT", detail);
    }

    public static ApiException forbidden() {
        return new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED", "Access denied");
    }

    public static ApiException missing() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Resource not found");
    }

    public static ApiException limited(long retryAfter) {
        return new ApiException(
                HttpStatus.TOO_MANY_REQUESTS,
                "RATE_LIMIT_EXCEEDED",
                "Too many requests",
                retryAfter);
    }
}
