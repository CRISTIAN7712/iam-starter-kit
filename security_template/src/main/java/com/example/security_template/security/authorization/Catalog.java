package com.example.security_template.security.authorization;

import com.example.security_template.audit.AuditEvents;
import com.example.security_template.shared.exception.ApiException;
import com.example.security_template.shared.response.Queries;
import com.example.security_template.user.dto.UserResponse;
import com.example.security_template.user.service.Users;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class Catalog {
    public enum Kind {
        ROLE("roles", "system_role"),
        PERMISSION("permissions", "system_permission");

        final String table;
        final String systemColumn;

        Kind(String table, String systemColumn) {
            this.table = table;
            this.systemColumn = systemColumn;
        }

        String columns() {
            return "e.id, e.name, e.code, e.description, e.active, e."
                    + systemColumn
                    + " as protected_resource, e.created_at, e.updated_at, "
                    + (this == ROLE ? "cast(null as varchar) as module" : "e.module");
        }
    }

    public record Entry(
            long id,
            String name,
            String code,
            String description,
            String module,
            boolean active,
            boolean protectedResource,
            Instant createdAt,
            Instant updatedAt) {}

    public record RoleInput(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Pattern(regexp = "[A-Z][A-Z0-9_]{1,79}") String code,
            @Size(max = 500) String description) {}

    public record PermissionInput(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Pattern(regexp = "[A-Z][A-Z0-9_]{1,79}") String code,
            @Size(max = 500) String description,
            @NotBlank @Pattern(regexp = "[a-z][a-z0-9_-]{0,79}") String module) {}

    public record Status(@NotNull Boolean active) {}

    private static final Map<String, String> SORT =
            Map.of("id", "e.id", "name", "e.name", "code", "e.code", "createdAt", "e.created_at");
    private final JdbcClient jdbc;
    private final AdministrationGuard guard;
    private final AuditEvents audit;

    public Page<Entry> list(Kind kind, String search, String module, Pageable page) {
        String filter =
                kind == Kind.PERMISSION
                        ? " and (cast(:module as varchar) is null or e.module = :module)"
                        : "";
        Map<String, Object> parameters = new HashMap<>();
        if (kind == Kind.PERMISSION) {
            parameters.put("module", module);
        }
        parameters.put("search", Queries.search(search));
        String fields =
                "lower(e.name) like :search escape '!' or lower(e.code) like :search escape '!'";
        if (kind == Kind.PERMISSION) {
            fields += " or e.module like :search escape '!'";
        }
        return Queries.page(
                jdbc,
                kind.columns(),
                "from " + kind.table + " e where (" + fields + ")" + filter,
                parameters,
                page,
                SORT,
                Entry.class);
    }

    public Entry get(Kind kind, long id) {
        return jdbc.sql("select " + kind.columns() + " from " + kind.table + " e where e.id = :id")
                .param("id", id)
                .query(Entry.class)
                .optional()
                .orElseThrow(ApiException::missing);
    }

    @Transactional
    public Entry save(
            Kind kind,
            Long id,
            long actor,
            String name,
            String code,
            String description,
            String module,
            HttpServletRequest request) {
        guard.lock();
        if (kind == Kind.PERMISSION && code.equals("PASSWORD_CHANGE_REQUIRED")) {
            throw ApiException.conflict("Permission code is reserved");
        }
        if (id == null) {
            String moduleColumn = kind == Kind.PERMISSION ? ", module" : "";
            String moduleValue = kind == Kind.PERMISSION ? ", :module" : "";
            var insert =
                    jdbc.sql(
                                    "insert into "
                                            + kind.table
                                            + "(name, code, description, created_at, updated_at"
                                            + moduleColumn
                                            + ") values (:name, :code, :description, now(), now()"
                                            + moduleValue
                                            + ") returning id")
                            .param("name", name.strip())
                            .param("code", code)
                            .param("description", description);
            if (kind == Kind.PERMISSION) {
                insert.param("module", module);
            }
            long created = insert.query(Long.class).single();
            audit.write(actor, kind + "_CREATED", kind.name(), created, "SUCCESS", request);
            return get(kind, created);
        }
        var existing = modifiable(kind, id, actor);
        if (!existing.code().equals(code)) {
            throw ApiException.conflict("The code is immutable");
        }
        var update =
                jdbc.sql(
                                "update "
                                        + kind.table
                                        + " set name = :name, description = :description, "
                                        + "updated_at = now(), version = version + 1"
                                        + (kind == Kind.PERMISSION ? ", module = :module" : "")
                                        + " where id = :id")
                        .param("name", name.strip())
                        .param("description", description)
                        .param("id", id);
        if (kind == Kind.PERMISSION) {
            update.param("module", module);
        }
        update.update();
        audit.write(actor, kind + "_UPDATED", kind.name(), id, "SUCCESS", request);
        return get(kind, id);
    }

    @Transactional
    public void status(Kind kind, long id, long actor, boolean active, HttpServletRequest request) {
        guard.lock();
        modifiable(kind, id, actor);
        jdbc.sql(
                        "update "
                                + kind.table
                                + " set active = :active, updated_at = now(), version = version + 1 where id = :id")
                .param("active", active)
                .param("id", id)
                .update();
        audit.write(actor, kind + "_STATUS_CHANGED", kind.name(), id, "SUCCESS", request);
    }

    @Transactional
    public void delete(Kind kind, long id, long actor, HttpServletRequest request) {
        guard.lock();
        modifiable(kind, id, actor);
        if (kind == Kind.ROLE) {
            if (jdbc.sql("select exists(select from user_roles where role_id = :id)")
                    .param("id", id)
                    .query(Boolean.class)
                    .single()) {
                throw ApiException.conflict("The role is still assigned");
            }
            jdbc.sql("delete from role_permissions where role_id = :id").param("id", id).update();
        } else {
            if (jdbc.sql(
                            """
                    select exists(select from role_permissions rp join roles r on r.id = rp.role_id
                    where rp.permission_id = :id and r.code <> 'SUPER_ADMIN')
                    """)
                    .param("id", id)
                    .query(Boolean.class)
                    .single()) {
                throw ApiException.conflict("The permission is still assigned");
            }
            jdbc.sql(
                            """
                    delete from role_permissions rp using roles r
                    where rp.role_id = r.id and rp.permission_id = :id and r.code = 'SUPER_ADMIN'
                    """)
                    .param("id", id)
                    .update();
        }
        jdbc.sql("delete from " + kind.table + " where id = :id").param("id", id).update();
        audit.write(actor, kind + "_DELETED", kind.name(), id, "SUCCESS", request);
    }

    @Transactional
    public void assign(
            long actor,
            long roleId,
            Set<Long> ids,
            boolean replace,
            boolean remove,
            HttpServletRequest request) {
        guard.lock();
        modifiable(Kind.ROLE, roleId, actor);
        var codes = new HashSet<String>();
        for (long id : ids) {
            codes.add(get(Kind.PERMISSION, id).code());
        }
        guard.delegated(actor, codes);
        if (replace) {
            jdbc.sql("delete from role_permissions where role_id = :id")
                    .param("id", roleId)
                    .update();
        }
        for (long id : ids) {
            if (remove) {
                jdbc.sql(
                                "delete from role_permissions where role_id = :role and permission_id = :id")
                        .param("role", roleId)
                        .param("id", id)
                        .update();
            } else {
                jdbc.sql(
                                """
                        insert into role_permissions(role_id, permission_id, assigned_at, assigned_by)
                        values (:role, :id, now(), :actor) on conflict (role_id, permission_id) do nothing
                        """)
                        .param("role", roleId)
                        .param("id", id)
                        .param("actor", actor)
                        .update();
            }
        }
        audit.write(
                actor,
                replace
                        ? "ROLE_PERMISSIONS_REPLACED"
                        : remove ? "ROLE_PERMISSION_REMOVED" : "ROLE_PERMISSION_ASSIGNED",
                "ROLE",
                roleId,
                "SUCCESS",
                request);
    }

    public Page<Entry> related(Kind result, long id, Pageable page) {
        get(result == Kind.ROLE ? Kind.PERMISSION : Kind.ROLE, id);
        String relation =
                result == Kind.ROLE
                        ? " where exists(select from role_permissions where role_id = e.id and permission_id = :id)"
                        : " where exists(select from role_permissions where permission_id = e.id and role_id = :id)";
        return Queries.page(
                jdbc,
                result.columns(),
                "from " + result.table + " e" + relation,
                Map.of("id", id),
                page,
                SORT,
                Entry.class);
    }

    public Page<UserResponse> users(long id, Pageable page) {
        get(Kind.ROLE, id);
        return Queries.page(
                jdbc,
                Users.USER_COLUMNS,
                "from users u where exists(select from user_roles"
                        + " where user_id = u.id and role_id = :id)",
                Map.of("id", id),
                page,
                Map.of("id", "u.id", "username", "u.username", "createdAt", "u.created_at"),
                UserResponse.class);
    }

    public Page<String> modules(Pageable page) {
        return Queries.page(
                jdbc,
                "module",
                "from (select distinct module, module as id from permissions) m",
                Map.of(),
                page,
                Map.of("module", "m.module"),
                String.class);
    }

    private Entry modifiable(Kind kind, long id, long actor) {
        var entry = get(kind, id);
        if (entry.protectedResource()) {
            throw ApiException.conflict("System entries are protected");
        }
        if (kind == Kind.ROLE) {
            guard.role(actor, id);
        } else {
            guard.delegated(actor, Set.of(entry.code()));
        }
        return entry;
    }
}
