package com.example.security_template.session.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;

@Getter
@Entity
@Table(name = "user_sessions")
public class UserSession {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private String ipAddress;
    private String userAgent;
    private Instant createdAt;
    private Instant lastActivityAt;
    private Instant expiresAt;
    private Instant revokedAt;
    private String revocationReason;

    protected UserSession() {}
}
