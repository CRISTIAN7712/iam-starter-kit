package com.example.security_template.session;

import com.example.security_template.shared.config.SecurityProperties;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class SessionStore {
    public record SessionResponse(
            long id,
            long userId,
            String ipAddress,
            String userAgent,
            Instant createdAt,
            Instant lastActivityAt,
            Instant expiresAt) {}

    private final JdbcClient jdbc;
    private final SecurityProperties properties;

    public SessionResponse create(long userId, String ip, String agent, Instant now) {
        jdbc.sql(
                        """
                update user_sessions set revoked_at = now(), revocation_reason = 'SESSION_LIMIT'
                where id in (select id from user_sessions where user_id = :user and revoked_at is null
                    and expires_at > now() order by created_at desc, id desc offset :keep)
                """)
                .param("user", userId)
                .param("keep", properties.session().maxActive() - 1)
                .update();
        return jdbc.sql(
                        """
                insert into user_sessions(user_id, ip_address, user_agent, created_at, last_activity_at, expires_at)
                values (:user, :ip, :agent, :now, :now, :expiry)
                returning id, user_id, ip_address, user_agent, created_at, last_activity_at, expires_at
                """)
                .param("user", userId)
                .param("ip", ip)
                .param("agent", agent)
                .param("now", utc(now))
                .param("expiry", utc(now.plus(properties.session().maxLifetime())))
                .query(SessionResponse.class)
                .single();
    }

    public Optional<SessionResponse> active(long userId, long sessionId) {
        return jdbc.sql(
                        """
                select id, user_id, ip_address, user_agent, created_at, last_activity_at, expires_at
                from user_sessions where id = :id and user_id = :user and revoked_at is null and expires_at > now()
                """)
                .param("id", sessionId)
                .param("user", userId)
                .query(SessionResponse.class)
                .optional();
    }

    public void touch(long sessionId) {
        jdbc.sql(
                        """
                update user_sessions set last_activity_at = now() where id = :id and revoked_at is null
                and last_activity_at < now() - interval '1 minute'
                """)
                .param("id", sessionId)
                .update();
    }

    public Page<SessionResponse> page(long userId, Pageable page) {
        List<SessionResponse> rows =
                jdbc.sql(
                                """
                select id, user_id, ip_address, user_agent, created_at, last_activity_at, expires_at
                from user_sessions where user_id = :user and revoked_at is null and expires_at > now()
                order by created_at desc, id desc limit :limit offset :offset
                """)
                        .param("user", userId)
                        .param("limit", page.getPageSize())
                        .param("offset", page.getOffset())
                        .query(SessionResponse.class)
                        .list();
        long total =
                jdbc.sql(
                                """
                select count(*) from user_sessions where user_id = :user and revoked_at is null and expires_at > now()
                """)
                        .param("user", userId)
                        .query(Long.class)
                        .single();
        return new PageImpl<>(rows, page, total);
    }

    public int revoke(long userId, Long sessionId, String reason) {
        int changed =
                jdbc.sql(
                                """
                update user_sessions set revoked_at = now(), revocation_reason = :reason
                where user_id = :user and revoked_at is null and id = coalesce(:id, id)
                """)
                        .param("reason", reason)
                        .param("user", userId)
                        .param("id", sessionId, java.sql.Types.BIGINT)
                        .update();
        jdbc.sql(
                        """
                update refresh_tokens t set revoked_at = now() from user_sessions s
                where t.user_session_id = s.id and s.user_id = :user and s.revoked_at is not null
                    and s.id = coalesce(:id, s.id) and t.revoked_at is null
                """)
                .param("user", userId)
                .param("id", sessionId, java.sql.Types.BIGINT)
                .update();
        return changed;
    }

    public static OffsetDateTime utc(Instant now) {
        return now.atOffset(ZoneOffset.UTC);
    }
}
