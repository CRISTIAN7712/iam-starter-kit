package com.example.security_template.security.authorization;

import com.example.security_template.shared.exception.ApiException;
import com.example.security_template.token.TokenValues;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
@RequiredArgsConstructor
public class RateLimits {
    private final JdbcClient jdbc;
    private final Clock clock;

    @Transactional(propagation = Propagation.REQUIRES_NEW, noRollbackFor = ApiException.class)
    public void check(String operation, String subject, int limit, Duration window) {
        long seconds = window.toSeconds();
        long current = clock.instant().getEpochSecond();
        long start = Math.floorDiv(current, seconds) * seconds;
        var bucket =
                OffsetDateTime.ofInstant(java.time.Instant.ofEpochSecond(start), ZoneOffset.UTC);
        int hits =
                jdbc.sql(
                                """
                insert into security_rate_limits(operation, subject_hash, window_start, hits)
                values (:operation, :subject, :bucket, 1)
                on conflict (operation, subject_hash, window_start) do update
                    set hits = least(security_rate_limits.hits::bigint + 1, 2147483647)::integer
                returning hits
                """)
                        .param("operation", operation)
                        .param("subject", TokenValues.hash(subject))
                        .param("bucket", bucket)
                        .query(Integer.class)
                        .single();
        if (hits > limit) {
            throw ApiException.limited(start + seconds - current);
        }
    }
}
