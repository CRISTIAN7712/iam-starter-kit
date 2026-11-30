package com.example.security_template.audit;

import com.example.security_template.shared.exception.ApiException;
import com.example.security_template.shared.response.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/audit")
@RequiredArgsConstructor
@Tag(name = "Audit")
public class AuditController {
    private static final int EXPORT_LIMIT = 1000;
    private static final String COLUMNS =
            """
            id, actor_user_id, action, resource_type, resource_id, description, ip_address,
            user_agent, result, cast(metadata as varchar) as metadata, created_at
            """;

    public record AuditLogResponse(
            long id,
            Long actorUserId,
            String action,
            String resourceType,
            Long resourceId,
            String description,
            String ipAddress,
            String userAgent,
            String result,
            String metadata,
            OffsetDateTime createdAt) {}

    public record Filters(
            @Positive Long userId,
            @Size(max = 80) String action,
            @Size(max = 80) String resourceType,
            @Size(max = 24) String result,
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime from,
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime to) {}

    public record Export(java.util.List<AuditLogResponse> entries, boolean truncated) {}

    private final JdbcClient jdbc;

    @GetMapping
    @PreAuthorize("hasAuthority('AUDIT_READ')")
    @Operation(description = "Required permission: AUDIT_READ")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: id, action, createdAt.",
            schema = @Schema(type = "string"),
            example = "createdAt,desc")
    public ApiResponse.Paged<AuditLogResponse> list(
            @jakarta.validation.Valid @ModelAttribute Filters filters,
            @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(find(filters, page));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('AUDIT_READ')")
    @Operation(description = "Required permission: AUDIT_READ")
    public ApiResponse<AuditLogResponse> get(@Positive @PathVariable long id) {
        return ApiResponse.of(
                jdbc.sql("select " + COLUMNS + " from audit_logs where id = :id")
                        .param("id", id)
                        .query(AuditLogResponse.class)
                        .optional()
                        .orElseThrow(ApiException::missing));
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasAuthority('AUDIT_READ')")
    @Operation(description = "Required permission: AUDIT_READ")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: id, action, createdAt.",
            schema = @Schema(type = "string"),
            example = "createdAt,desc")
    public ApiResponse.Paged<AuditLogResponse> user(
            @Positive @PathVariable long userId, @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(find(new Filters(userId, null, null, null, null, null), page));
    }

    @GetMapping("/export")
    @PreAuthorize("hasAuthority('AUDIT_EXPORT')")
    @Operation(description = "Required permission: AUDIT_EXPORT. Returns at most 1000 rows.")
    public ApiResponse<Export> export(@jakarta.validation.Valid @ModelAttribute Filters filters) {
        var page = find(filters, PageRequest.of(0, EXPORT_LIMIT));
        return ApiResponse.of(new Export(page.getContent(), page.hasNext()));
    }

    private Page<AuditLogResponse> find(Filters filters, Pageable page) {
        if (filters.from() != null
                && filters.to() != null
                && !filters.from().isBefore(filters.to())) {
            throw ApiException.invalid("The end date must be after the start date");
        }
        var args = new HashMap<String, Object>();
        var source = new StringBuilder("from audit_logs where 1 = 1");
        filter(source, args, "actor_user_id = :value", "actor", filters.userId());
        filter(source, args, "action = :value", "action", filters.action());
        filter(source, args, "resource_type = :value", "resource", filters.resourceType());
        filter(source, args, "result = :value", "result", filters.result());
        filter(source, args, "created_at >= :value", "from", filters.from());
        filter(source, args, "created_at < :value", "to", filters.to());
        return Queries.page(
                jdbc,
                COLUMNS,
                source.toString(),
                args,
                page,
                Map.of("id", "id", "createdAt", "created_at", "action", "action"),
                AuditLogResponse.class);
    }

    private void filter(
            StringBuilder source,
            Map<String, Object> args,
            String condition,
            String key,
            Object value) {
        if (value != null) {
            source.append(" and ").append(condition.replace(":value", ":" + key));
            args.put(key, value);
        }
    }
}
