package com.example.security_template.shared.config;

import com.example.security_template.audit.AuditEvents;
import com.example.security_template.auth.dto.AuthRequests.AccountRequest;
import com.example.security_template.auth.service.AccountService;
import com.example.security_template.security.authorization.AdministrationGuard;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class Bootstrap implements ApplicationRunner {
    private final SecurityProperties properties;
    private final AdministrationGuard guard;
    private final JdbcClient jdbc;
    private final AccountService accounts;
    private final AuditEvents audit;
    private final Validator validator;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        var bootstrap = properties.bootstrap();
        if (!bootstrap.enabled()) {
            return;
        }
        guard.lock();
        if (jdbc.sql(
                        """
                select exists(select from user_roles ur join roles r on r.id = ur.role_id
                    where r.code = 'SUPER_ADMIN')
                """)
                .query(Boolean.class)
                .single()) {
            return;
        }
        var input =
                new AccountRequest(
                        "System",
                        "Administrator",
                        bootstrap.adminUsername(),
                        bootstrap.adminEmail(),
                        null,
                        bootstrap.adminPassword(),
                        bootstrap.adminPassword());
        if (!validator.validate(input).isEmpty()) {
            throw new IllegalStateException("Bootstrap administrator configuration is invalid");
        }
        var user = accounts.create(input, false, null, null);
        jdbc.sql(
                        """
                insert into user_roles(user_id, role_id, assigned_at)
                select :user, id, now() from roles where code = 'SUPER_ADMIN'
                """)
                .param("user", user.getId())
                .update();
        audit.write(user.getId(), "ADMIN_BOOTSTRAPPED", "USER", user.getId(), "SUCCESS", null);
    }
}
