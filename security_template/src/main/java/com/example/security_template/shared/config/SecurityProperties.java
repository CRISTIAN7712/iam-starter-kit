package com.example.security_template.shared.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("app.security")
public record SecurityProperties(
        @Valid Jwt jwt,
        @Valid Password password,
        @Valid Login login,
        @Valid Session session,
        @Valid Cors cors,
        @Valid Bootstrap bootstrap,
        @Valid Limits limits) {
    public record Jwt(
            @Pattern(regexp = "RS256|HS256") String algorithm,
            @NotBlank String issuer,
            @NotBlank String audience,
            @NotNull Duration accessTokenTtl,
            @NotNull Duration refreshTokenTtl,
            @NotNull Duration clockSkew,
            String privateKeyLocation,
            String publicKeyLocation,
            String secret,
            @NotBlank String keyId) {
        @AssertTrue
        public boolean isTtlValid() {
            return accessTokenTtl.isPositive()
                    && refreshTokenTtl.isPositive()
                    && !clockSkew.isNegative();
        }
    }

    public record Password(
            @Min(4) @Max(16) int bcryptStrength,
            @Min(15) @Max(72) int minLength,
            String denylistLocation) {}

    public record Login(@Min(1) int maxAttempts, @NotNull Duration lockDuration) {
        @AssertTrue
        public boolean isDurationValid() {
            return lockDuration.toSeconds() >= 1;
        }
    }

    public record Session(
            @Min(1) int maxActive, @NotNull Duration maxLifetime, boolean cleanupEnabled) {
        @AssertTrue
        public boolean isLifetimeValid() {
            return maxLifetime.isPositive();
        }
    }

    public record Cors(
            List<String> allowedOrigins,
            List<String> allowedMethods,
            List<String> allowedHeaders,
            boolean allowCredentials) {
        @AssertTrue
        public boolean isOriginsValid() {
            return allowedOrigins != null
                    && allowedOrigins.stream()
                            .allMatch(
                                    origin -> {
                                        var uri = java.net.URI.create(origin);
                                        return uri.getHost() != null
                                                && uri.getUserInfo() == null
                                                && uri.getQuery() == null
                                                && uri.getFragment() == null
                                                && uri.getPath().isEmpty()
                                                && ("https".equals(uri.getScheme())
                                                        || "http".equals(uri.getScheme()));
                                    });
        }
    }

    public record Bootstrap(
            boolean enabled, String adminEmail, String adminUsername, String adminPassword) {}

    public record Limits(
            @Min(1) int loginIp, @Min(1) int refreshIp, @Min(1) int attemptRetentionDays) {}
}
