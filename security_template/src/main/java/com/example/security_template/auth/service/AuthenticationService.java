package com.example.security_template.auth.service;

import com.example.security_template.audit.AuditEvents;
import com.example.security_template.auth.dto.AuthRequests.LoginRequest;
import com.example.security_template.security.jwt.AccessTokens;
import com.example.security_template.session.SessionStore;
import com.example.security_template.session.SessionStore.SessionResponse;
import com.example.security_template.shared.config.SecurityProperties;
import com.example.security_template.shared.exception.ApiException;
import com.example.security_template.token.TokenValues;
import com.example.security_template.user.entity.User;
import com.example.security_template.user.repository.UserRepository;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.servlet.http.HttpServletRequest;
import java.time.*;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.*;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthenticationService {
    public record TokenResponse(
            String accessToken,
            String refreshToken,
            String tokenType,
            Instant expiresAt,
            boolean mustChangePassword) {}

    private record Rotation(
            long id,
            long sessionId,
            long userId,
            OffsetDateTime expiresAt,
            OffsetDateTime consumedAt,
            OffsetDateTime revokedAt) {}

    private final AuthenticationManager manager;
    private final UserRepository users;
    private final SessionStore sessions;
    private final AccessTokens access;
    private final AuditEvents audit;
    private final SecurityProperties settings;
    private final JdbcClient jdbc;
    private final MeterRegistry metrics;
    private final Clock clock;

    @Transactional(noRollbackFor = ApiException.class)
    public TokenResponse login(LoginRequest input, HttpServletRequest request) {
        String identifier = normalize(input.identifier());
        User user = users.lockByIdentifier(identifier).orElse(null);
        Instant now = clock.instant();
        boolean authenticated;
        try {
            manager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(
                            new CredentialProvider.Candidate(user), input.password()));
            authenticated = user.canAuthenticate(now);
        } catch (AuthenticationException exception) {
            authenticated = false;
            if (user != null) {
                var previous = user.getLockedUntil();
                user.recordFailure(
                        now, settings.login().maxAttempts(), settings.login().lockDuration());
                if (user.getLockedUntil() != null && !user.getLockedUntil().equals(previous)) {
                    audit.write(
                            user.getId(),
                            "ACCOUNT_LOCKED",
                            "USER",
                            user.getId(),
                            "SUCCESS",
                            request);
                }
            }
        }
        Long id = user == null ? null : user.getId();
        jdbc.sql(
                        """
                insert into login_attempts(user_id, identifier_hash, ip_address, successful, failure_reason, created_at)
                values (:user, :digest, :ip, :successful, :reason, now())
                """)
                .param("user", id)
                .param("digest", TokenValues.hash(identifier))
                .param("ip", request.getRemoteAddr())
                .param("successful", authenticated)
                .param("reason", authenticated ? null : "REJECTED")
                .update();
        audit.write(id, "LOGIN", "USER", id, authenticated ? "SUCCESS" : "FAILURE", request);
        metrics.counter("security.authentication", "result", authenticated ? "success" : "failure")
                .increment();
        if (!authenticated) {
            throw ApiException.invalidCredentials();
        }
        user.recordLogin(now);
        var session =
                sessions.create(
                        user.getId(), request.getRemoteAddr(), AuditEvents.userAgent(request), now);
        return issue(user, session, null, now);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public TokenResponse refresh(String raw, HttpServletRequest request) {
        String digest = TokenValues.hash(raw);
        var initial = lookup(digest);
        var user = users.lockById(initial.userId()).orElseThrow(ApiException::invalidToken);
        var token = lookup(digest);
        if (token.consumedAt() != null) {
            sessions.revoke(user.getId(), token.sessionId(), "REFRESH_REUSE");
            audit.write(
                    user.getId(),
                    "REFRESH_REUSE",
                    "SESSION",
                    token.sessionId(),
                    "FAILURE",
                    request);
            throw ApiException.invalidToken();
        }
        var now = clock.instant();
        var session =
                sessions.active(user.getId(), token.sessionId())
                        .orElseThrow(ApiException::invalidToken);
        if (token.revokedAt() != null
                || !token.expiresAt().toInstant().isAfter(now)
                || !user.canAuthenticate(now)
                || user.isMustChangePassword()) {
            throw ApiException.invalidToken();
        }
        jdbc.sql("update refresh_tokens set consumed_at = now() where id = :id")
                .param("id", token.id())
                .update();
        sessions.touch(session.id());
        audit.write(user.getId(), "TOKEN_REFRESHED", "SESSION", session.id(), "SUCCESS", request);
        return issue(user, session, token.id(), now);
    }

    @Transactional
    public void revoke(long userId, Long sessionId, String reason, HttpServletRequest request) {
        users.lockById(userId).orElseThrow(ApiException::missing);
        if (sessions.revoke(userId, sessionId, reason) == 0
                && sessionId != null
                && reason.equals("USER_REVOCATION")) {
            throw ApiException.missing();
        }
        audit.write(userId, reason, "SESSION", sessionId, "SUCCESS", request);
    }

    private Rotation lookup(String digest) {
        return jdbc.sql(
                        """
                select t.id, s.id as session_id, s.user_id, t.expires_at, t.consumed_at, t.revoked_at
                from refresh_tokens t join user_sessions s on s.id = t.user_session_id where t.token_hash = :hash
                """)
                .param("hash", digest)
                .query(Rotation.class)
                .optional()
                .orElseThrow(ApiException::invalidToken);
    }

    private TokenResponse issue(User user, SessionResponse session, Long parent, Instant now) {
        String raw = TokenValues.generate();
        var expiry = now.plus(settings.jwt().refreshTokenTtl());
        if (session.expiresAt().isBefore(expiry)) {
            expiry = session.expiresAt();
        }
        jdbc.sql(
                        """
                insert into refresh_tokens(user_session_id, token_hash, parent_token_id, issued_at, expires_at)
                values (:session, :hash, :parent, :now, :expiry)
                """)
                .param("session", session.id())
                .param("hash", TokenValues.hash(raw))
                .param("parent", parent)
                .param("now", SessionStore.utc(now))
                .param("expiry", SessionStore.utc(expiry))
                .update();
        var jwt =
                access.issue(
                        user.getId(), session.id(), user.getSecurityVersion(), session.expiresAt());
        return new TokenResponse(
                jwt.getTokenValue(),
                raw,
                "Bearer",
                jwt.getExpiresAt(),
                user.isMustChangePassword());
    }

    public static String normalize(String value) {
        return value.strip().toLowerCase(Locale.ROOT);
    }
}
