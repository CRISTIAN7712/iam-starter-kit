package com.example.security_template.token.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;

@Getter
@Entity
@Table(name = "refresh_tokens")
public class RefreshToken {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userSessionId;
    private String tokenHash;
    private Long parentTokenId;
    private Instant issuedAt;
    private Instant expiresAt;
    private Instant consumedAt;
    private Instant revokedAt;

    protected RefreshToken() {}
}
