package com.example.security_template.user.service;

import static com.example.security_template.auth.service.AuthenticationService.normalize;

import com.example.security_template.audit.AuditEvents;
import com.example.security_template.security.authorization.AdministrationGuard;
import com.example.security_template.session.SessionStore;
import com.example.security_template.shared.exception.ApiException;
import com.example.security_template.shared.response.Queries;
import com.example.security_template.user.dto.UserResponse;
import com.example.security_template.user.entity.*;
import com.example.security_template.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.*;
import java.time.Clock;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class Users {
    public record Profile(
            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
            @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{3,100}") String username,
            @NotBlank @Email @Size(max = 254) String email,
            @Size(max = 40) String phone) {}

    public record Status(@NotNull UserStatus status) {}

    public record Assignment(@NotNull @Size(max = 100) Set<@NotNull @Positive Long> ids) {}

    public static final String USER_COLUMNS =
            """
            u.id, u.first_name, u.last_name, u.username, u.email, u.phone, u.status, u.email_verified,
            u.must_change_password, u.last_login_at, u.created_at, u.updated_at
            """;
    private final JdbcClient jdbc;
    private final UserRepository users;
    private final AdministrationGuard guard;
    private final SessionStore sessions;
    private final AuditEvents events;
    private final Clock clock;

    @Transactional(readOnly = true)
    public Page<UserResponse> find(String search, UserStatus status, String role, Pageable page) {
        var parameters = new HashMap<String, Object>();
        parameters.put("search", Queries.search(search));
        parameters.put("status", status == null ? null : status.name());
        parameters.put("role", role);
        return Queries.page(
                jdbc,
                USER_COLUMNS,
                """
                from users u where (lower(concat_ws(' ', u.first_name, u.last_name)) like :search escape '!'
                    or u.username like :search escape '!' or u.email like :search escape '!')
                and u.status = coalesce(:status, u.status)
                and (cast(:role as varchar) is null or exists(select from user_roles ur join roles r
                    on r.id = ur.role_id where ur.user_id = u.id and r.code = :role))
                """,
                parameters,
                page,
                Map.of("id", "u.id", "username", "u.username", "createdAt", "u.created_at"),
                UserResponse.class);
    }

    public UserResponse get(long id) {
        return UserResponse.from(users.findById(id).orElseThrow(ApiException::missing));
    }

    @Transactional
    public UserResponse edit(long actor, long id, Profile profile, HttpServletRequest request) {
        var user = locked(actor, id);
        if (user.getStatus() == UserStatus.DELETED) {
            throw ApiException.conflict("Restore the account first");
        }
        String email = normalize(profile.email());
        boolean emailChanged = !email.equals(user.getEmail());
        user.editProfile(
                profile.firstName().strip(),
                profile.lastName().strip(),
                normalize(profile.username()),
                email,
                profile.phone());
        if (emailChanged) {
            sessions.revoke(id, null, "EMAIL_CHANGED");
        }
        events.write(actor, "USER_UPDATED", "USER", id, "SUCCESS", request);
        return UserResponse.from(users.saveAndFlush(user));
    }

    @Transactional
    public void transition(
            long actor, long id, UserStatus next, String operation, HttpServletRequest request) {
        User user = locked(actor, id);
        var current = user.getStatus();
        if (operation.equals("USER_RESTORED")) {
            if (current != UserStatus.DELETED) {
                throw ApiException.conflict("The account is not deleted");
            }
            next = UserStatus.INACTIVE;
        } else {
            if (current == UserStatus.DELETED) {
                throw ApiException.conflict("Restore the account first");
            }
            if (operation.equals("USER_UNLOCKED")) {
                if (current != UserStatus.LOCKED) {
                    throw ApiException.conflict("The account is not temporarily locked");
                }
                next = UserStatus.ACTIVE;
            } else if (operation.equals("USER_STATUS_CHANGED")
                    && next != UserStatus.ACTIVE
                    && next != UserStatus.INACTIVE
                    && next != UserStatus.SUSPENDED) {
                throw ApiException.invalid("Unsupported administrative status");
            }
        }
        if (next != UserStatus.ACTIVE) {
            guard.requireAnotherAdmin(id);
        }
        user.transition(next, clock.instant());
        sessions.revoke(id, null, operation);
        events.write(actor, operation, "USER", id, "SUCCESS", request);
    }

    @Transactional
    public void forcePassword(long actor, long id, HttpServletRequest request) {
        var user = locked(actor, id);
        guard.requireAnotherAdmin(id);
        user.forcePasswordChange();
        sessions.revoke(id, null, "PASSWORD_CHANGE_FORCED");
        events.write(actor, "PASSWORD_CHANGE_FORCED", "USER", id, "SUCCESS", request);
    }

    @Transactional
    public void revokeSessions(long actor, long id, HttpServletRequest request) {
        locked(actor, id);
        sessions.revoke(id, null, "ADMIN_SESSION_REVOCATION");
        events.write(actor, "ADMIN_SESSION_REVOCATION", "USER", id, "SUCCESS", request);
    }

    @Transactional
    public void assign(
            long actor,
            long id,
            Set<Long> ids,
            boolean replace,
            boolean remove,
            HttpServletRequest request) {
        var user = locked(actor, id);
        if (user.getStatus() == UserStatus.DELETED) {
            throw ApiException.conflict("Restore the account first");
        }
        for (long role : ids) {
            guard.role(actor, role);
        }
        if ((replace || remove) && guard.isAssignedSuper(id)) {
            boolean preservesSuper =
                    replace
                            ? ids.stream().anyMatch(this::superRole)
                            : ids.stream().noneMatch(this::superRole);
            if (!preservesSuper) {
                guard.requireAnotherAdmin(id);
            }
        }
        if (replace) {
            jdbc.sql("delete from user_roles where user_id = :id").param("id", id).update();
        }
        for (long role : ids) {
            if (remove) {
                jdbc.sql("delete from user_roles where user_id = :id and role_id = :role")
                        .param("id", id)
                        .param("role", role)
                        .update();
            } else {
                jdbc.sql(
                                """
                        insert into user_roles(user_id, role_id, assigned_at, assigned_by)
                        values (:id, :role, now(), :actor) on conflict (user_id, role_id) do nothing
                        """)
                        .param("id", id)
                        .param("role", role)
                        .param("actor", actor)
                        .update();
            }
        }
        events.write(
                actor,
                replace
                        ? "USER_ROLES_REPLACED"
                        : remove ? "USER_ROLE_REMOVED" : "USER_ROLE_ASSIGNED",
                "USER",
                id,
                "SUCCESS",
                request,
                Map.of("roleIds", ids.stream().sorted().toList()));
    }

    private boolean superRole(long id) {
        return jdbc.sql("select code from roles where id = :id")
                .param("id", id)
                .query(String.class)
                .single()
                .equals("SUPER_ADMIN");
    }

    private User locked(long actor, long id) {
        guard.lock();
        guard.target(actor, id);
        return users.lockById(id).orElseThrow(ApiException::missing);
    }
}
