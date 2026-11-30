package com.example.security_template.user.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

@Getter
@Entity
@Table(name = "users")
@EntityListeners(AuditingEntityListener.class)
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String firstName;
    private String lastName;
    private String username;
    private String email;
    private String passwordHash;
    private String phone;

    @Enumerated(EnumType.STRING)
    private UserStatus status;

    private boolean emailVerified;
    private int failedLoginAttempts;
    private Instant lockedUntil;
    private Instant lastLoginAt;
    private Instant passwordChangedAt;
    private boolean mustChangePassword;
    private long securityVersion;
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;
    private Instant deletedAt;
    @Version private long version;

    protected User() {}

    public User(
            String firstName,
            String lastName,
            String username,
            String email,
            String passwordHash,
            String phone,
            boolean temporary) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.username = username;
        this.email = email;
        this.passwordHash = passwordHash;
        this.phone = phone;
        this.status = UserStatus.ACTIVE;
        this.mustChangePassword = temporary;
    }

    public boolean canAuthenticate(Instant now) {
        return status == UserStatus.ACTIVE
                || (status == UserStatus.LOCKED
                        && lockedUntil != null
                        && !lockedUntil.isAfter(now));
    }

    public void recordFailure(Instant now, int maximum, java.time.Duration lockDuration) {
        if (status != UserStatus.ACTIVE
                && (status != UserStatus.LOCKED
                        || lockedUntil == null
                        || lockedUntil.isAfter(now))) {
            return;
        }
        if (status == UserStatus.LOCKED) {
            failedLoginAttempts = 0;
        }
        if (++failedLoginAttempts >= maximum) {
            status = UserStatus.LOCKED;
            lockedUntil = now.plus(lockDuration);
        }
    }

    public void recordLogin(Instant now) {
        status = UserStatus.ACTIVE;
        lockedUntil = null;
        failedLoginAttempts = 0;
        lastLoginAt = now;
    }

    public void changePassword(String encodedPassword, Instant now) {
        passwordHash = encodedPassword;
        passwordChangedAt = now;
        mustChangePassword = false;
        securityVersion++;
    }

    public void forcePasswordChange() {
        mustChangePassword = true;
        securityVersion++;
    }

    public void editProfile(
            String firstName, String lastName, String username, String email, String phone) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.username = username;
        this.phone = phone;
        if (!this.email.equals(email)) {
            this.email = email;
            emailVerified = false;
            securityVersion++;
        }
    }

    public void transition(UserStatus next, Instant now) {
        status = next;
        deletedAt = next == UserStatus.DELETED ? now : null;
        lockedUntil = null;
        failedLoginAttempts = 0;
        securityVersion++;
    }
}
