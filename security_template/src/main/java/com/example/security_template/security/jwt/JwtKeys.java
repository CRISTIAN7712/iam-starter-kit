package com.example.security_template.security.jwt;

import com.example.security_template.shared.config.SecurityProperties;
import com.nimbusds.jose.jwk.*;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.interfaces.RSAPrivateCrtKey;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.*;
import java.util.Base64;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ResourceLoader;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.*;
import org.springframework.security.oauth2.jwt.*;

@Configuration
public class JwtKeys {
    record KeyMaterial(RSAPublicKey publicKey, RSAPrivateKey privateKey, SecretKeySpec secret) {}

    @Bean
    KeyMaterial keyMaterial(SecurityProperties props, ResourceLoader resources, Environment env)
            throws GeneralSecurityException, IOException {
        var jwt = props.jwt();
        boolean production = env.matchesProfiles("prod");
        if (production
                && (env.matchesProfiles("dev", "test")
                        || props.cors().allowedOrigins().stream()
                                .anyMatch(origin -> !origin.startsWith("https://")))) {
            throw new IllegalStateException(
                    "Production requires an isolated profile and HTTPS frontend origins");
        }
        if ("HS256".equals(jwt.algorithm())) {
            var secret = Base64.getDecoder().decode(jwt.secret());
            if (secret.length < 32) {
                throw new IllegalStateException("JWT_SECRET must encode at least 32 bytes");
            }
            return new KeyMaterial(null, null, new SecretKeySpec(secret, "HmacSHA256"));
        }
        if (jwt.privateKeyLocation().isBlank()
                && jwt.publicKeyLocation().isBlank()
                && !production
                && env.matchesProfiles("dev", "test")) {
            var generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            var pair = generator.generateKeyPair();
            return new KeyMaterial(
                    (RSAPublicKey) pair.getPublic(), (RSAPrivateKey) pair.getPrivate(), null);
        }
        if (jwt.privateKeyLocation().isBlank() || jwt.publicKeyLocation().isBlank()) {
            throw new IllegalStateException("Both RSA key locations are required");
        }
        var factory = KeyFactory.getInstance("RSA");
        var privateKey =
                (RSAPrivateKey)
                        factory.generatePrivate(
                                new PKCS8EncodedKeySpec(
                                        readPem(
                                                resources,
                                                jwt.privateKeyLocation(),
                                                "PRIVATE KEY")));
        var publicKey =
                (RSAPublicKey)
                        factory.generatePublic(
                                new X509EncodedKeySpec(
                                        readPem(resources, jwt.publicKeyLocation(), "PUBLIC KEY")));
        if (publicKey.getModulus().bitLength() < 2048
                || !publicKey.getModulus().equals(privateKey.getModulus())
                || !(privateKey instanceof RSAPrivateCrtKey crt)
                || !crt.getPublicExponent().equals(publicKey.getPublicExponent())) {
            throw new IllegalStateException("RSA keys must match and use at least 2048 bits");
        }
        return new KeyMaterial(publicKey, privateKey, null);
    }

    private byte[] readPem(ResourceLoader resources, String location, String label)
            throws IOException {
        String text = resources.getResource(location).getContentAsString(StandardCharsets.US_ASCII);
        return Base64.getDecoder()
                .decode(
                        text.replace("-----BEGIN " + label + "-----", "")
                                .replace("-----END " + label + "-----", "")
                                .replaceAll("\\s", ""));
    }

    @Bean
    JwtEncoder jwtEncoder(KeyMaterial keys, SecurityProperties props) {
        String kid = props.jwt().keyId();
        JWK key =
                keys.secret() == null
                        ? new RSAKey.Builder(keys.publicKey())
                                .privateKey(keys.privateKey())
                                .keyID(kid)
                                .build()
                        : new OctetSequenceKey.Builder(keys.secret()).keyID(kid).build();
        return new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(key)));
    }

    @Bean
    JwtDecoder jwtDecoder(KeyMaterial keys, SecurityProperties props) {
        var jwt = props.jwt();
        NimbusJwtDecoder decoder =
                keys.secret() == null
                        ? NimbusJwtDecoder.withPublicKey(keys.publicKey())
                                .signatureAlgorithm(SignatureAlgorithm.RS256)
                                .build()
                        : NimbusJwtDecoder.withSecretKey(keys.secret())
                                .macAlgorithm(MacAlgorithm.HS256)
                                .build();
        decoder.setJwtValidator(
                new DelegatingOAuth2TokenValidator<>(
                        new JwtTimestampValidator(jwt.clockSkew()),
                        new JwtIssuerValidator(jwt.issuer()),
                        value -> {
                            if (value.getExpiresAt() != null
                                    && value.getIssuedAt() != null
                                    && value.getAudience() != null
                                    && value.getAudience().contains(jwt.audience())
                                    && jwt.keyId().equals(value.getHeaders().get("kid"))
                                    && "JWT".equals(value.getHeaders().get("typ"))) {
                                return OAuth2TokenValidatorResult.success();
                            }
                            return OAuth2TokenValidatorResult.failure(
                                    new OAuth2Error("invalid_token", "Invalid JWT claims", null));
                        }));
        return decoder;
    }
}
