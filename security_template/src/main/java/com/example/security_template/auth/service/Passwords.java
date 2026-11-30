package com.example.security_template.auth.service;

import com.example.security_template.shared.config.SecurityProperties;
import com.example.security_template.shared.exception.ApiException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.context.annotation.*;
import org.springframework.core.io.ResourceLoader;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class Passwords {
    private final SecurityProperties.Password policy;
    private final Set<String> denied;

    public Passwords(SecurityProperties properties, ResourceLoader resources) throws IOException {
        policy = properties.password();
        if (policy.denylistLocation() == null || policy.denylistLocation().isBlank()) {
            denied = Set.of();
        } else {
            denied =
                    resources
                            .getResource(policy.denylistLocation())
                            .getContentAsString(StandardCharsets.UTF_8)
                            .lines()
                            .map(value -> value.toLowerCase(Locale.ROOT))
                            .collect(Collectors.toUnmodifiableSet());
        }
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(policy.bcryptStrength());
    }

    public void validate(String password, String confirmation) {
        if (!password.equals(confirmation)
                || password.codePointCount(0, password.length()) < policy.minLength()
                || !fitsBcrypt(password)
                || denied.contains(password.toLowerCase(Locale.ROOT))) {
            throw ApiException.invalid(
                    "Password fails the configured password policy or confirmation");
        }
    }

    public static boolean fitsBcrypt(String password) {
        return StandardCharsets.UTF_8.newEncoder().canEncode(password)
                && password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }
}
