package com.example.security_template.permission.controller;

import com.example.security_template.auth.controller.AuthController;
import com.example.security_template.security.authorization.Catalog;
import com.example.security_template.shared.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/permissions")
@RequiredArgsConstructor
@Tag(name = "Permissions")
public class PermissionController {
    private final Catalog catalog;

    @GetMapping
    @PreAuthorize("hasAuthority('PERMISSION_READ')")
    @Operation(description = "Required permission: `PERMISSION_READ`")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: id, name, code, createdAt.",
            schema = @Schema(type = "string"),
            example = "code,asc")
    public ApiResponse.Paged<?> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String module,
            @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(catalog.list(Catalog.Kind.PERMISSION, search, module, page));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('PERMISSION_READ')")
    @Operation(description = "Required permission: `PERMISSION_READ`")
    public ApiResponse<?> get(@Positive @PathVariable long id) {
        return ApiResponse.of(catalog.get(Catalog.Kind.PERMISSION, id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('PERMISSION_CREATE')")
    @Operation(description = "Required permission: `PERMISSION_CREATE`")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> create(
            @Valid @RequestBody Catalog.PermissionInput input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        return ApiResponse.of(
                catalog.save(
                        Catalog.Kind.PERMISSION,
                        null,
                        AuthController.id(jwt),
                        input.name(),
                        input.code(),
                        input.description(),
                        input.module(),
                        request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('PERMISSION_UPDATE')")
    @Operation(description = "Required permission: `PERMISSION_UPDATE`")
    public ApiResponse<?> update(
            @Positive @PathVariable long id,
            @Valid @RequestBody Catalog.PermissionInput input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        return ApiResponse.of(
                catalog.save(
                        Catalog.Kind.PERMISSION,
                        id,
                        AuthController.id(jwt),
                        input.name(),
                        input.code(),
                        input.description(),
                        input.module(),
                        request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('PERMISSION_UPDATE')")
    @Operation(description = "Required permission: `PERMISSION_UPDATE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void status(
            @Positive @PathVariable long id,
            @Valid @RequestBody Catalog.Status input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        catalog.status(
                Catalog.Kind.PERMISSION, id, AuthController.id(jwt), input.active(), request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('PERMISSION_DELETE')")
    @Operation(description = "Required permission: `PERMISSION_DELETE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @Positive @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        catalog.delete(Catalog.Kind.PERMISSION, id, AuthController.id(jwt), request);
    }

    @GetMapping("/modules")
    @PreAuthorize("hasAuthority('PERMISSION_READ')")
    @Operation(description = "Required permission: `PERMISSION_READ`")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: module.",
            schema = @Schema(type = "string"),
            example = "module,asc")
    public ApiResponse.Paged<?> modules(@Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(catalog.modules(page));
    }

    @GetMapping("/{id}/roles")
    @PreAuthorize("hasAuthority('PERMISSION_READ')")
    @Operation(description = "Required permission: `PERMISSION_READ`")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: id, name, code, createdAt.",
            schema = @Schema(type = "string"),
            example = "name,asc")
    public ApiResponse.Paged<?> roles(
            @Positive @PathVariable long id, @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(catalog.related(Catalog.Kind.ROLE, id, page));
    }
}
