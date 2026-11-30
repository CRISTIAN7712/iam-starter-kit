package com.example.security_template.audit.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.Map;
import lombok.Getter;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Getter
@Entity
@Table(name = "audit_logs")
@Immutable
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long actorUserId;
    private String action;
    private String resourceType;
    private Long resourceId;
    private String description;
    private String ipAddress;
    private String userAgent;
    private String result;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> metadata;

    private Instant createdAt;

    protected AuditLog() {}
}
