package com.example.security_template.user.dto;

import com.example.security_template.user.entity.*;
import java.time.Instant;

public record UserResponse(
        long id,
        String firstName,
        String lastName,
        String username,
        String email,
        String phone,
        UserStatus status,
        boolean emailVerified,
        boolean mustChangePassword,
        Instant lastLoginAt,
        Instant createdAt,
        Instant updatedAt) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getUsername(),
                user.getEmail(),
                user.getPhone(),
                user.getStatus(),
                user.isEmailVerified(),
                user.isMustChangePassword(),
                user.getLastLoginAt(),
                user.getCreatedAt(),
                user.getUpdatedAt());
    }
}
