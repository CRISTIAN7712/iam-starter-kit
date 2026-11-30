package com.example.security_template.auth.service;

import static com.example.security_template.auth.service.AuthenticationService.normalize;

import com.example.security_template.security.authorization.RateLimits;
import com.example.security_template.shared.config.SecurityProperties;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AuthRateLimits {
    private final RateLimits counters;
    private final SecurityProperties settings;

    public void login(String identifier, String ip) {
        counters.check("login-ip", ip, settings.limits().loginIp(), Duration.ofMinutes(1));
        counters.check(
                "login-account-ip",
                normalize(identifier) + "|" + ip,
                settings.login().maxAttempts(),
                settings.login().lockDuration());
    }

    public void refresh(String ip) {
        counters.check("refresh-ip", ip, settings.limits().refreshIp(), Duration.ofMinutes(1));
    }

    public void changePassword(long userId) {
        counters.check(
                "password-change",
                Long.toString(userId),
                settings.login().maxAttempts(),
                Duration.ofMinutes(15));
    }
}
