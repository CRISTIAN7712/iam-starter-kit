package com.example.security_template.shared.config;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class Maintenance {
    private final JdbcClient jdbc;
    private final SecurityProperties settings;

    @Scheduled(fixedDelayString = "PT1H")
    @Transactional
    public void clean() {
        int days = settings.limits().attemptRetentionDays();
        jdbc.sql(
                        "delete from login_attempts where created_at < now() - make_interval(days => :days)")
                .param("days", days)
                .update();
        jdbc.sql("delete from security_rate_limits where window_start < now() - interval '2 days'")
                .update();
        jdbc.sql("delete from password_reset_tokens where expires_at < now()").update();
        jdbc.sql("delete from email_verification_tokens where expires_at < now()").update();
        if (settings.session().cleanupEnabled()) {
            jdbc.sql(
                            "delete from refresh_tokens where user_session_id in "
                                    + "(select id from user_sessions where expires_at < now())")
                    .update();
            jdbc.sql("delete from user_sessions where expires_at < now()").update();
        }
    }
}
