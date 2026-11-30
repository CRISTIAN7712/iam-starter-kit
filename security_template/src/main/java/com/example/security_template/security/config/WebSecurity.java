package com.example.security_template.security.config;

import com.example.security_template.audit.AuditEvents;
import com.example.security_template.auth.service.CredentialProvider;
import com.example.security_template.security.authorization.Authorities;
import com.example.security_template.session.SessionStore;
import com.example.security_template.shared.config.SecurityProperties;
import com.example.security_template.user.repository.UserRepository;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.time.Clock;
import java.util.List;
import org.slf4j.MDC;
import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.*;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;
import tools.jackson.databind.ObjectMapper;

@Configuration
@EnableMethodSecurity
public class WebSecurity {
    @Bean
    AuthenticationManager authenticationManager(CredentialProvider provider) {
        return new ProviderManager(provider);
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityProperties settings,
            Environment env,
            UserRepository users,
            SessionStore sessions,
            Authorities authorities,
            Clock clock,
            ObjectMapper mapper,
            AuditEvents audit)
            throws Exception {
        String root = "/api/v1/auth";
        org.springframework.security.web.AuthenticationEntryPoint entryPoint =
                (request, response, error) -> {
                    response.setHeader("WWW-Authenticate", "Bearer");
                    write(
                            mapper,
                            request,
                            response,
                            401,
                            "UNAUTHORIZED",
                            "Authentication required or invalid");
                };
        http.csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(cors(settings)))
                .sessionManagement(
                        session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(AbstractHttpConfigurer::disable)
                .headers(
                        headers ->
                                headers.contentSecurityPolicy(
                                        csp ->
                                                csp.policyDirectives(
                                                        "default-src 'self'; frame-ancestors 'none'")))
                .authorizeHttpRequests(
                        rules -> {
                            rules.requestMatchers(
                                            HttpMethod.POST, root + "/login", root + "/refresh")
                                    .permitAll();
                            rules.requestMatchers(
                                            HttpMethod.GET,
                                            "/actuator/health",
                                            "/actuator/health/liveness",
                                            "/actuator/health/readiness")
                                    .permitAll();
                            if (env.matchesProfiles("dev") && !env.matchesProfiles("prod")) {
                                rules.requestMatchers(
                                                "/swagger-ui.html",
                                                "/swagger-ui/**",
                                                "/v3/api-docs",
                                                "/v3/api-docs/**")
                                        .permitAll();
                            }
                            rules.requestMatchers(
                                            HttpMethod.POST,
                                            root + "/logout",
                                            root + "/logout-all",
                                            root + "/change-password")
                                    .authenticated();
                            rules.anyRequest()
                                    .access(
                                            (auth, context) -> {
                                                var authentication = auth.get();
                                                return new org.springframework.security
                                                        .authorization.AuthorizationDecision(
                                                        authentication
                                                                        instanceof
                                                                        JwtAuthenticationToken
                                                                && authentication
                                                                        .getAuthorities()
                                                                        .stream()
                                                                        .noneMatch(
                                                                                value ->
                                                                                        value.getAuthority()
                                                                                                .equals(
                                                                                                        "PASSWORD_CHANGE_REQUIRED")));
                                            });
                        })
                .exceptionHandling(
                        errors ->
                                errors.authenticationEntryPoint(entryPoint)
                                        .accessDeniedHandler(
                                                (request, response, error) -> {
                                                    Long actor = null;
                                                    if (request.getUserPrincipal()
                                                            instanceof JwtAuthenticationToken jwt) {
                                                        actor = Long.valueOf(jwt.getName());
                                                    }
                                                    audit.denied(actor, request);
                                                    write(
                                                            mapper,
                                                            request,
                                                            response,
                                                            403,
                                                            "ACCESS_DENIED",
                                                            "Access denied");
                                                }))
                .oauth2ResourceServer(
                        server ->
                                server.authenticationEntryPoint(entryPoint)
                                        .jwt(
                                                jwt ->
                                                        jwt.jwtAuthenticationConverter(
                                                                value -> {
                                                                    long id;
                                                                    long sid;
                                                                    long version;
                                                                    try {
                                                                        id =
                                                                                Long.parseLong(
                                                                                        value
                                                                                                .getSubject());
                                                                        sid =
                                                                                Long.parseLong(
                                                                                        value
                                                                                                .getClaimAsString(
                                                                                                        "sid"));
                                                                        version =
                                                                                Long.parseLong(
                                                                                        value
                                                                                                .getClaimAsString(
                                                                                                        "ver"));
                                                                    } catch (
                                                                            IllegalArgumentException
                                                                                    failure) {
                                                                        throw new org
                                                                                .springframework
                                                                                .security.oauth2
                                                                                .server.resource
                                                                                .InvalidBearerTokenException(
                                                                                "Invalid claims");
                                                                    }
                                                                    var user =
                                                                            users.findById(id)
                                                                                    .orElse(null);
                                                                    if (user == null
                                                                            || user
                                                                                            .getSecurityVersion()
                                                                                    != version
                                                                            || !user
                                                                                    .canAuthenticate(
                                                                                            clock
                                                                                                    .instant())
                                                                            || sessions.active(
                                                                                            id, sid)
                                                                                    .isEmpty()) {
                                                                        throw new org
                                                                                .springframework
                                                                                .security.oauth2
                                                                                .server.resource
                                                                                .InvalidBearerTokenException(
                                                                                "Invalid session");
                                                                    }
                                                                    sessions.touch(sid);
                                                                    var permissions =
                                                                            user
                                                                                            .isMustChangePassword()
                                                                                    ? List.of(
                                                                                            "PASSWORD_CHANGE_REQUIRED")
                                                                                    : authorities
                                                                                            .permissions(
                                                                                                    id);
                                                                    return new JwtAuthenticationToken(
                                                                            value,
                                                                            permissions.stream()
                                                                                    .map(
                                                                                            SimpleGrantedAuthority
                                                                                                    ::new)
                                                                                    .toList(),
                                                                            Long.toString(id));
                                                                })));
        return http.build();
    }

    private static CorsConfigurationSource cors(SecurityProperties properties) {
        var config = new CorsConfiguration();
        config.setAllowedOrigins(properties.cors().allowedOrigins());
        config.setAllowedMethods(properties.cors().allowedMethods());
        config.setAllowedHeaders(properties.cors().allowedHeaders());
        config.setAllowCredentials(properties.cors().allowCredentials());
        config.setExposedHeaders(List.of("Retry-After", "X-Request-Id"));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    private static void write(
            ObjectMapper mapper,
            HttpServletRequest request,
            HttpServletResponse response,
            int status,
            String code,
            String detail)
            throws IOException {
        response.setStatus(status);
        response.setContentType("application/problem+json");
        var body = new java.util.LinkedHashMap<String, Object>();
        body.put("type", "about:blank");
        body.put("title", org.springframework.http.HttpStatus.valueOf(status).getReasonPhrase());
        body.put("status", status);
        body.put("detail", detail);
        body.put("instance", request.getRequestURI());
        body.put("code", code);
        body.put("traceId", MDC.get("traceId"));
        mapper.writeValue(response.getOutputStream(), body);
    }
}
