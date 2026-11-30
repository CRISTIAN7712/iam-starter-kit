package com.example.security_template.security.jwt;

import com.example.security_template.shared.config.SecurityProperties;
import com.example.security_template.token.TokenValues;
import java.time.*;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jose.jws.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AccessTokens {
    private final JwtEncoder encoder;
    private final SecurityProperties properties;
    private final Clock clock;

    public Jwt issue(long userId, long sessionId, long version, Instant sessionExpiry) {
        var config = properties.jwt();
        var now = clock.instant();
        var expiry = now.plus(config.accessTokenTtl());
        if (sessionExpiry.isBefore(expiry)) {
            expiry = sessionExpiry;
        }
        var claims =
                JwtClaimsSet.builder()
                        .issuer(config.issuer())
                        .subject(Long.toString(userId))
                        .audience(List.of(config.audience()))
                        .issuedAt(now)
                        .expiresAt(expiry)
                        .id(TokenValues.generate())
                        .claim("sid", Long.toString(sessionId))
                        .claim("ver", Long.toString(version))
                        .build();
        JwsAlgorithm algorithm =
                "HS256".equals(config.algorithm()) ? MacAlgorithm.HS256 : SignatureAlgorithm.RS256;
        var header = JwsHeader.with(algorithm).type("JWT").keyId(config.keyId()).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims));
    }
}
