package com.example.security_template.auth.dto;

import jakarta.validation.constraints.*;

public final class AuthRequests {
    private AuthRequests() {}

    public record LoginRequest(
            @NotBlank @Size(max = 254) String identifier,
            @NotNull @Size(min = 1, max = 72) String password) {}

    public record AccountRequest(
            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
            @NotBlank @Pattern(regexp = "[a-zA-Z0-9._-]{3,100}") String username,
            @NotBlank @Email @Size(max = 254) String email,
            @Size(max = 40) String phone,
            @NotNull @Size(max = 72) String password,
            @NotNull @Size(max = 72) String confirmation) {}

    public record RefreshTokenRequest(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{43}") String refreshToken) {}

    public record ChangePasswordRequest(
            @NotNull @Size(min = 1, max = 72) String currentPassword,
            @NotNull @Size(max = 72) String password,
            @NotNull @Size(max = 72) String confirmation) {}
}
