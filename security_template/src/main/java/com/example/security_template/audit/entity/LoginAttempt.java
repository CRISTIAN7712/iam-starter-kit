package com.example.security_template.audit.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;

@Getter
@Entity
@Table(name = "login_attempts")
public class LoginAttempt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private String identifierHash;
    private String ipAddress;
    private boolean successful;
    private String failureReason;
    private Instant createdAt;

    protected LoginAttempt() {}
}
