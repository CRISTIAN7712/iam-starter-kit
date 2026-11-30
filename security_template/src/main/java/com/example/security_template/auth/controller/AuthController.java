package com.example.security_template.auth.controller;

import com.example.security_template.auth.dto.AuthRequests.*;
import com.example.security_template.auth.service.*;
import com.example.security_template.security.authorization.Authorities;
import com.example.security_template.session.SessionStore;
import com.example.security_template.shared.exception.ApiException;
import com.example.security_template.shared.response.ApiResponse;
import com.example.security_template.user.dto.UserResponse;
import com.example.security_template.user.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication")
public class AuthController {
    private final AccountService accounts;
    private final AuthenticationService auth;
    private final AuthRateLimits limits;
    private final UserRepository users;
    private final Authorities authorities;
    private final SessionStore sessions;

    @PostMapping("/register")
    @PreAuthorize("hasAuthority('USER_CREATE')")
    @Operation(description = "Requires the SUPER_ADMIN role and USER_CREATE permission")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserResponse> register(
            @Valid @RequestBody AccountRequest input,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest request) {
        return ApiResponse.of(UserResponse.from(accounts.create(input, true, id(jwt), request)));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthenticationService.TokenResponse>> login(
            @Valid @RequestBody LoginRequest input, HttpServletRequest request) {
        limits.login(input.identifier(), request.getRemoteAddr());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(ApiResponse.of(auth.login(input, request)));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthenticationService.TokenResponse>> refresh(
            @Valid @RequestBody RefreshTokenRequest input, HttpServletRequest request) {
        limits.refresh(request.getRemoteAddr());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(ApiResponse.of(auth.refresh(input.refreshToken(), request)));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal Jwt jwt, HttpServletRequest request) {
        auth.revoke(id(jwt), sessionId(jwt), "LOGOUT", request);
    }

    @PostMapping("/logout-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logoutAll(@AuthenticationPrincipal Jwt jwt, HttpServletRequest request) {
        auth.revoke(id(jwt), null, "LOGOUT_ALL", request);
    }

    @PostMapping("/change-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void change(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest input,
            HttpServletRequest request) {
        limits.changePassword(id(jwt));
        accounts.change(id(jwt), sessionId(jwt), input, request);
    }

    public record AccountView(
            UserResponse user, java.util.Set<String> roles, java.util.Set<String> permissions) {}

    @GetMapping("/me")
    public ApiResponse<AccountView> me(@AuthenticationPrincipal Jwt jwt) {
        long userId = id(jwt);
        return ApiResponse.of(
                new AccountView(
                        UserResponse.from(
                                users.findById(userId).orElseThrow(ApiException::missing)),
                        authorities.roles(userId),
                        authorities.permissions(userId)));
    }

    @GetMapping("/me/roles")
    public ApiResponse<?> roles(@AuthenticationPrincipal Jwt jwt) {
        return ApiResponse.of(authorities.roles(id(jwt)));
    }

    @GetMapping("/me/permissions")
    public ApiResponse<?> permissions(@AuthenticationPrincipal Jwt jwt) {
        return ApiResponse.of(authorities.permissions(id(jwt)));
    }

    @GetMapping("/sessions")
    public ApiResponse.Paged<?> listSessions(
            @AuthenticationPrincipal Jwt jwt, @Parameter(hidden = true) Pageable page) {
        return ApiResponse.Paged.of(sessions.page(id(jwt), page));
    }

    @DeleteMapping("/sessions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(
            @AuthenticationPrincipal Jwt jwt,
            @Positive @PathVariable long id,
            HttpServletRequest request) {
        auth.revoke(id(jwt), id, "USER_REVOCATION", request);
    }

    public static long id(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    private static long sessionId(Jwt jwt) {
        return Long.parseLong(jwt.getClaimAsString("sid"));
    }
}
