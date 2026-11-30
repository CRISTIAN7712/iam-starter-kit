package com.example.security_template.user.controller;

import com.example.security_template.auth.controller.AuthController;
import com.example.security_template.auth.dto.AuthRequests.AccountRequest;
import com.example.security_template.auth.service.AccountService;
import com.example.security_template.security.authorization.Authorities;
import com.example.security_template.session.SessionStore;
import com.example.security_template.shared.response.ApiResponse;
import com.example.security_template.user.dto.UserResponse;
import com.example.security_template.user.entity.UserStatus;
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
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "Users")
public class UserController {
    private final Users users;
    private final AccountService accounts;
    private final Authorities authorities;
    private final SessionStore sessions;

    @GetMapping
    @PreAuthorize("hasAuthority('USER_READ')")
    @Operation(description = "Required permission: `USER_READ`")
    @Parameter(
            name = "sort",
            in = ParameterIn.QUERY,
            description = "Sort as field,asc or field,desc. Fields: id, username, createdAt.",
            schema = @Schema(type = "string"),
            example = "createdAt,desc")
    public ApiResponse.Paged<?> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) String role,
            @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(users.find(search, status, role, page));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('USER_READ')")
    @Operation(description = "Required permission: `USER_READ`")
    public ApiResponse<?> get(@Positive @PathVariable long id) {
        return ApiResponse.of(users.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('USER_CREATE')")
    @Operation(description = "Requires the SUPER_ADMIN role and USER_CREATE permission")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> create(
            @Valid @RequestBody AccountRequest input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        return ApiResponse.of(
                UserResponse.from(accounts.create(input, true, AuthController.id(jwt), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('USER_UPDATE')")
    @Operation(description = "Required permission: `USER_UPDATE`")
    public ApiResponse<?> edit(
            @Positive @PathVariable long id,
            @Valid @RequestBody Users.Profile input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        return ApiResponse.of(users.edit(AuthController.id(jwt), id, input, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('USER_DELETE')")
    @Operation(description = "Required permission: `USER_DELETE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @Positive @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.transition(AuthController.id(jwt), id, UserStatus.DELETED, "USER_DELETED", request);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('USER_CHANGE_STATUS')")
    @Operation(description = "Required permission: `USER_CHANGE_STATUS`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void status(
            @Positive @PathVariable long id,
            @Valid @RequestBody Users.Status input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.transition(
                AuthController.id(jwt), id, input.status(), "USER_STATUS_CHANGED", request);
    }

    @PostMapping("/{id}/restore")
    @PreAuthorize("hasAuthority('USER_DELETE')")
    @Operation(description = "Required permission: `USER_DELETE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void restore(
            @Positive @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.transition(AuthController.id(jwt), id, null, "USER_RESTORED", request);
    }

    @PostMapping("/{id}/unlock")
    @PreAuthorize("hasAuthority('USER_CHANGE_STATUS')")
    @Operation(description = "Required permission: `USER_CHANGE_STATUS`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unlock(
            @Positive @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.transition(AuthController.id(jwt), id, null, "USER_UNLOCKED", request);
    }

    @GetMapping("/{id}/roles")
    @PreAuthorize("hasAuthority('USER_READ')")
    @Operation(description = "Required permission: `USER_READ`")
    public ApiResponse<?> roles(@Positive @PathVariable long id) {
        return ApiResponse.of(authorities.roles(users.get(id).id()));
    }

    @PutMapping("/{id}/roles")
    @PreAuthorize("hasAuthority('USER_ASSIGN_ROLE')")
    @Operation(description = "Required permission: `USER_ASSIGN_ROLE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void replaceRoles(
            @Positive @PathVariable long id,
            @Valid @RequestBody Users.Assignment input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.assign(AuthController.id(jwt), id, input.ids(), true, false, request);
    }

    @PostMapping("/{id}/roles/{roleId}")
    @PreAuthorize("hasAuthority('USER_ASSIGN_ROLE')")
    @Operation(description = "Required permission: `USER_ASSIGN_ROLE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addRole(
            @Positive @PathVariable long id,
            @Positive @PathVariable long roleId,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.assign(AuthController.id(jwt), id, Set.of(roleId), false, false, request);
    }

    @DeleteMapping("/{id}/roles/{roleId}")
    @PreAuthorize("hasAuthority('USER_ASSIGN_ROLE')")
    @Operation(description = "Required permission: `USER_ASSIGN_ROLE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeRole(
            @Positive @PathVariable long id,
            @Positive @PathVariable long roleId,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.assign(AuthController.id(jwt), id, Set.of(roleId), false, true, request);
    }

    @GetMapping("/{id}/permissions")
    @PreAuthorize("hasAuthority('USER_READ')")
    @Operation(description = "Required permission: `USER_READ`")
    public ApiResponse<?> permissions(@Positive @PathVariable long id) {
        return ApiResponse.of(authorities.permissions(users.get(id).id()));
    }

    @GetMapping("/{id}/sessions")
    @PreAuthorize("hasAuthority('SESSION_READ')")
    @Operation(description = "Required permission: `SESSION_READ`")
    public ApiResponse.Paged<?> sessions(
            @Positive @PathVariable long id, @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(sessions.page(users.get(id).id(), page));
    }

    @DeleteMapping("/{id}/sessions")
    @PreAuthorize("hasAuthority('SESSION_REVOKE')")
    @Operation(description = "Required permission: `SESSION_REVOKE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revokeSessions(
            @Positive @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.revokeSessions(AuthController.id(jwt), id, request);
    }

    @PostMapping("/{id}/force-password-change")
    @PreAuthorize("hasAuthority('USER_UPDATE')")
    @Operation(description = "Required permission: `USER_UPDATE`")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void forcePassword(
            @Positive @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        users.forcePassword(AuthController.id(jwt), id, request);
    }
}
