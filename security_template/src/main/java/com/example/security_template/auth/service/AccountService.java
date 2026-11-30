package com.example.security_template.auth.service;

import static com.example.security_template.auth.service.AuthenticationService.normalize;

import com.example.security_template.audit.AuditEvents;
import com.example.security_template.auth.dto.AuthRequests.*;
import com.example.security_template.security.authorization.AdministrationGuard;
import com.example.security_template.session.SessionStore;
import com.example.security_template.shared.exception.ApiException;
import com.example.security_template.user.entity.*;
import com.example.security_template.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.time.*;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AccountService {
    private final UserRepository users;
    private final JdbcClient jdbc;
    private final Passwords passwords;
    private final PasswordEncoder encoder;
    private final AdministrationGuard guard;
    private final SessionStore sessions;
    private final AuditEvents audit;
    private final Clock clock;

    @Transactional
    public User create(
            AccountRequest input, boolean temporary, Long actor, HttpServletRequest request) {
        if (actor != null) {
            guard.lock();
            if (!guard.isSuper(actor)) {
                throw ApiException.forbidden();
            }
        }
        passwords.validate(input.password(), input.confirmation());
        User user =
                users.save(
                        new User(
                                input.firstName().strip(),
                                input.lastName().strip(),
                                normalize(input.username()),
                                normalize(input.email()),
                                encoder.encode(input.password()),
                                input.phone(),
                                temporary));
        var initialRoles =
                jdbc.sql(
                                """
                insert into user_roles(user_id, role_id, assigned_at, assigned_by)
                select :user, id, now(), :actor from roles where code = 'USER' and active
                returning role_id
                """)
                        .param("user", user.getId())
                        .param("actor", actor)
                        .query(Long.class)
                        .list();
        audit.write(
                actor,
                "USER_CREATED",
                "USER",
                user.getId(),
                "SUCCESS",
                request,
                Map.of("roleIds", initialRoles));
        return user;
    }

    @Transactional
    public void change(
            long userId, long sessionId, ChangePasswordRequest input, HttpServletRequest request) {
        var user = users.lockById(userId).orElseThrow(ApiException::missing);
        if (sessions.active(userId, sessionId).isEmpty()
                || !Passwords.fitsBcrypt(input.currentPassword())
                || !encoder.matches(input.currentPassword(), user.getPasswordHash())) {
            throw ApiException.invalidCredentials();
        }
        passwords.validate(input.password(), input.confirmation());
        if (encoder.matches(input.password(), user.getPasswordHash())) {
            throw ApiException.invalid("Choose a different password");
        }
        var now = clock.instant();
        user.changePassword(encoder.encode(input.password()), now);
        if (user.getStatus() == UserStatus.LOCKED) {
            user.transition(UserStatus.ACTIVE, now);
        }
        sessions.revoke(userId, null, "PASSWORD_CHANGED");
        audit.write(userId, "PASSWORD_CHANGED", "USER", userId, "SUCCESS", request);
    }
}
