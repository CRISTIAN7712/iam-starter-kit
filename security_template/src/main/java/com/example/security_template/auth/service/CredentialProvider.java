package com.example.security_template.auth.service;

import com.example.security_template.user.entity.User;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class CredentialProvider implements AuthenticationProvider {
    private final PasswordEncoder encoder;
    private final String dummyHash;

    public CredentialProvider(PasswordEncoder encoder) {
        this.encoder = encoder;
        this.dummyHash = encoder.encode(com.example.security_template.token.TokenValues.generate());
    }

    public record Candidate(User user) {}

    @Override
    public Authentication authenticate(Authentication request) {
        User user = ((Candidate) request.getPrincipal()).user();
        String password = (String) request.getCredentials();
        boolean valid =
                Passwords.fitsBcrypt(password)
                        && encoder.matches(
                                password, user == null ? dummyHash : user.getPasswordHash());
        if (user == null || !valid) {
            throw new BadCredentialsException("Authentication failed");
        }
        return UsernamePasswordAuthenticationToken.authenticated(
                user.getId(), null, java.util.List.of());
    }

    @Override
    public boolean supports(Class<?> type) {
        return UsernamePasswordAuthenticationToken.class.isAssignableFrom(type);
    }
}
