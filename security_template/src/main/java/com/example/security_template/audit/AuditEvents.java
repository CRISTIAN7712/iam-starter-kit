package com.example.security_template.audit;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
public class AuditEvents {
    private final JdbcClient jdbc;
    private final ObjectMapper json;

    public void write(
            Long actor,
            String action,
            String resource,
            Long id,
            String result,
            HttpServletRequest request) {
        write(actor, action, resource, id, result, request, null);
    }

    public void write(
            Long actor,
            String action,
            String resource,
            Long id,
            String result,
            HttpServletRequest request,
            Map<String, ?> metadata) {
        jdbc.sql(
                        """
                insert into audit_logs(actor_user_id, action, resource_type, resource_id,
                                       ip_address, user_agent, result, metadata, created_at)
                values (:actor, :action, :resource, :id, :ip, :agent, :result, cast(:metadata as jsonb), now())
                """)
                .param("actor", actor)
                .param("action", action)
                .param("resource", resource)
                .param("id", id)
                .param("ip", request == null ? null : request.getRemoteAddr())
                .param("agent", request == null ? null : userAgent(request))
                .param("result", result)
                .param("metadata", metadata == null ? null : json.writeValueAsString(metadata))
                .update();
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void denied(Long actor, HttpServletRequest request) {
        write(actor, "ACCESS_DENIED", "HTTP_REQUEST", null, "FAILURE", request);
    }

    public static String userAgent(HttpServletRequest request) {
        var value = request.getHeader("User-Agent");
        if (value == null) {
            return null;
        }
        var clean = value.replace("\u0000", "");
        int limit = Math.min(clean.codePointCount(0, clean.length()), 512);
        return clean.substring(0, clean.offsetByCodePoints(0, limit));
    }
}
