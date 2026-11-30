package com.example.security_template.security.authorization;

import com.example.security_template.shared.exception.ApiException;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdministrationGuard {
    private final JdbcClient jdbc;
    private final Authorities authorities;

    public void lock() {
        jdbc.sql("select pg_advisory_xact_lock(68421973)").query((rs, row) -> true).single();
    }

    public void target(long actor, long target) {
        if (!isSuper(actor) && isAssignedSuper(target)) {
            throw ApiException.forbidden();
        }
        var assigned =
                jdbc.sql(
                                """
                select distinct p.code from user_roles ur join role_permissions rp on rp.role_id = ur.role_id
                join permissions p on p.id = rp.permission_id where ur.user_id = :user
                """)
                        .param("user", target)
                        .query(String.class)
                        .set();
        delegated(actor, assigned);
    }

    public void role(long actor, long role) {
        var code =
                jdbc.sql("select code from roles where id = :id")
                        .param("id", role)
                        .query(String.class)
                        .optional()
                        .orElseThrow(ApiException::missing);
        if (code.equals("SUPER_ADMIN") && !isSuper(actor)) {
            throw ApiException.forbidden();
        }
        var assigned =
                jdbc.sql(
                                """
                select p.code from role_permissions rp join permissions p on p.id = rp.permission_id
                where rp.role_id = :role
                """)
                        .param("role", role)
                        .query(String.class)
                        .set();
        delegated(actor, assigned);
    }

    public void delegated(long actor, Set<String> requested) {
        if (!isSuper(actor) && !authorities.permissions(actor).containsAll(requested)) {
            throw ApiException.forbidden();
        }
    }

    public boolean isSuper(long actor) {
        return authorities.roles(actor).contains("SUPER_ADMIN");
    }

    public boolean isAssignedSuper(long id) {
        return jdbc.sql(
                        """
                select exists(select from user_roles ur join roles r on r.id = ur.role_id
                    where ur.user_id = :id and r.code = 'SUPER_ADMIN')
                """)
                .param("id", id)
                .query(Boolean.class)
                .single();
    }

    public void requireAnotherAdmin(long affected) {
        if (isAssignedSuper(affected)
                && !jdbc.sql(
                                """
                select exists(select from users u join user_roles ur on ur.user_id = u.id
                    join roles r on r.id = ur.role_id where r.code = 'SUPER_ADMIN' and r.active
                    and u.id <> :id and u.status = 'ACTIVE' and not u.must_change_password)
                """)
                        .param("id", affected)
                        .query(Boolean.class)
                        .single()) {
            throw ApiException.conflict(
                    "The operation would remove the last operational super administrator");
        }
    }
}
