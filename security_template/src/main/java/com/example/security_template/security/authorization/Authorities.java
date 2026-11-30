package com.example.security_template.security.authorization;

import java.util.Set;
import java.util.TreeSet;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class Authorities {
    private final JdbcClient jdbc;

    public Set<String> permissions(long userId) {
        return new TreeSet<>(
                jdbc.sql(
                                """
                select distinct p.code from user_roles ur
                join roles r on r.id = ur.role_id and r.active
                join role_permissions rp on rp.role_id = r.id
                join permissions p on p.id = rp.permission_id and p.active
                where ur.user_id = :id
                """)
                        .param("id", userId)
                        .query(String.class)
                        .list());
    }

    public Set<String> roles(long userId) {
        return new TreeSet<>(
                jdbc.sql(
                                """
                select r.code from user_roles ur join roles r on r.id = ur.role_id and r.active
                where ur.user_id = :id
                """)
                        .param("id", userId)
                        .query(String.class)
                        .list());
    }
}
