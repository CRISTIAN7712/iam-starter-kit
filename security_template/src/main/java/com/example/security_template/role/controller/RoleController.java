package com.example.security_template.role.controller;

import com.example.security_template.auth.controller.AuthController;
import com.example.security_template.security.authorization.Catalog;
import com.example.security_template.shared.response.ApiResponse;
import com.example.security_template.user.service.Users;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/roles")
@RequiredArgsConstructor
@Tag(name = "Roles")
public class RoleController {
    private final Catalog catalog;

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_READ')")
    @Operation(description = "Required permission: `ROLE_READ`")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: id, name, code, createdAt.",
            schema = @Schema(type = "string"),
            example = "name,asc")
    public ApiResponse.Paged<?> list(
            @RequestParam(required = false) String search,
            @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(catalog.list(Catalog.Kind.ROLE, search, null, page));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_READ')")
    @Operation(description = "Required permission: `ROLE_READ`")
    public ApiResponse<?> get(@Positive @PathVariable long id) {
        return ApiResponse.of(catalog.get(Catalog.Kind.ROLE, id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_CREATE')")
    @Operation(description = "Required permission: `ROLE_CREATE`")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> create(
            @Valid @RequestBody Catalog.RoleInput input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        return ApiResponse.of(
                catalog.save(
                        Catalog.Kind.ROLE,
                        null,
                        AuthController.id(jwt),
                        input.name(),
                        input.code(),
                        input.description(),
                        null,
                        request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_UPDATE')")
    @Operation(description = "Required permission: `ROLE_UPDATE`")
    public ApiResponse<?> update(
            @Positive @PathVariable long id,
            @Valid @RequestBody Catalog.RoleInput input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        return ApiResponse.of(
                catalog.save(
                        Catalog.Kind.ROLE,
                        id,
                        AuthController.id(jwt),
                        input.name(),
                        input.code(),
                        input.description(),
                        null,
                        request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('ROLE_UPDATE')")
    @Operation(description = "Required permission: `ROLE_UPDATE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void status(
            @Positive @PathVariable long id,
            @Valid @RequestBody Catalog.Status input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        catalog.status(Catalog.Kind.ROLE, id, AuthController.id(jwt), input.active(), request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_DELETE')")
    @Operation(description = "Required permission: `ROLE_DELETE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @Positive @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        catalog.delete(Catalog.Kind.ROLE, id, AuthController.id(jwt), request);
    }

    @GetMapping("/{id}/users")
    @PreAuthorize("hasAuthority('ROLE_READ') and hasAuthority('USER_READ')")
    @Operation(description = "Required permissions: ROLE_READ and USER_READ")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: id, username, createdAt.",
            schema = @Schema(type = "string"),
            example = "username,asc")
    public ApiResponse.Paged<?> users(
            @Positive @PathVariable long id, @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(catalog.users(id, page));
    }

    @GetMapping("/{id}/permissions")
    @PreAuthorize("hasAuthority('ROLE_READ')")
    @Operation(description = "Required permission: `ROLE_READ`")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: id, name, code, createdAt.",
            schema = @Schema(type = "string"),
            example = "code,asc")
    public ApiResponse.Paged<?> permissions(
            @Positive @PathVariable long id, @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(catalog.related(Catalog.Kind.PERMISSION, id, page));
    }

    @PutMapping("/{id}/permissions")
    @PreAuthorize("hasAuthority('ROLE_ASSIGN_PERMISSION')")
    @Operation(description = "Required permission: `ROLE_ASSIGN_PERMISSION`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void replace(
            @Positive @PathVariable long id,
            @Valid @RequestBody Users.Assignment input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        catalog.assign(AuthController.id(jwt), id, input.ids(), true, false, request);
    }

    @PostMapping("/{id}/permissions/{permissionId}")
    @PreAuthorize("hasAuthority('ROLE_ASSIGN_PERMISSION')")
    @Operation(description = "Required permission: `ROLE_ASSIGN_PERMISSION`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(
            @Positive @PathVariable long id,
            @Positive @PathVariable long permissionId,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        catalog.assign(AuthController.id(jwt), id, Set.of(permissionId), false, false, request);
    }

    @DeleteMapping("/{id}/permissions/{permissionId}")
    @PreAuthorize("hasAuthority('ROLE_ASSIGN_PERMISSION')")
    @Operation(description = "Required permission: `ROLE_ASSIGN_PERMISSION`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(
            @Positive @PathVariable long id,
            @Positive @PathVariable long permissionId,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        catalog.assign(AuthController.id(jwt), id, Set.of(permissionId), false, true, request);
    }
}
