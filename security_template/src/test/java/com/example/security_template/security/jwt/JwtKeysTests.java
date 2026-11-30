package com.example.security_template.security.jwt;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.security_template.shared.config.SecurityProperties;
import com.example.security_template.token.TokenValues;
import java.nio.file.*;
import java.security.KeyPairGenerator;
import java.time.*;
import java.util.Base64;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.DefaultResourceLoader;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.oauth2.jose.jws.*;
import org.springframework.security.oauth2.jwt.*;

class JwtKeysTests {
    private final JwtKeys keys = new JwtKeys();
    private final DefaultResourceLoader resources = new DefaultResourceLoader();

    @Test
    void validatesJwtIssuerAudienceKidAndTime() throws Exception {
        var properties = properties("RS256", "", "", "");
        var material = keys.keyMaterial(properties, resources, environment("test"));
        var encoder = keys.jwtEncoder(material, properties);
        var decoder = keys.jwtDecoder(material, properties);
        var now = Instant.now();
        var token =
                new AccessTokens(encoder, properties, Clock.systemUTC())
                        .issue(12, 42, 5, now.plusSeconds(300));
        assertThat(decoder.decode(token.getTokenValue()).getSubject()).isEqualTo("12");

        var secondary =
                new NimbusJwtEncoder(
                        new com.nimbusds.jose.jwk.source.ImmutableJWKSet<>(
                                new com.nimbusds.jose.jwk.JWKSet(
                                        new com.nimbusds.jose.jwk.RSAKey.Builder(
                                                        material.publicKey())
                                                .privateKey(material.privateKey())
                                                .keyID("secondary")
                                                .build())));
        assertThatThrownBy(
                        () ->
                                decoder.decode(
                                        encode(
                                                secondary,
                                                "secondary",
                                                "issuer",
                                                "audience",
                                                now,
                                                now.plusSeconds(100))))
                .isInstanceOf(JwtException.class);
        assertThatThrownBy(
                        () ->
                                decoder.decode(
                                        encode(
                                                encoder,
                                                "active",
                                                "foreign",
                                                "audience",
                                                now,
                                                now.plusSeconds(100))))
                .isInstanceOf(JwtException.class);
        assertThatThrownBy(
                        () ->
                                decoder.decode(
                                        encode(
                                                encoder,
                                                "active",
                                                "issuer",
                                                "other",
                                                now,
                                                now.plusSeconds(100))))
                .isInstanceOf(JwtException.class);
        assertThatThrownBy(
                        () ->
                                decoder.decode(
                                        encode(
                                                encoder,
                                                "active",
                                                "issuer",
                                                "audience",
                                                now.minusSeconds(100),
                                                now.minusSeconds(90))))
                .isInstanceOf(JwtException.class);
        var early =
                encoder.encode(
                        JwtEncoderParameters.from(
                                JwsHeader.with(SignatureAlgorithm.RS256)
                                        .type("JWT")
                                        .keyId("active")
                                        .build(),
                                claims("issuer", "audience", now, now.plusSeconds(200))
                                        .notBefore(now.plusSeconds(120))
                                        .build()));
        assertThatThrownBy(() -> decoder.decode(early.getTokenValue()))
                .isInstanceOf(JwtException.class);

        var other =
                keys.jwtEncoder(
                        keys.keyMaterial(properties, resources, environment("test")), properties);
        assertThatThrownBy(
                        () ->
                                decoder.decode(
                                        encode(
                                                other,
                                                "active",
                                                "issuer",
                                                "audience",
                                                now,
                                                now.plusSeconds(100))))
                .isInstanceOf(JwtException.class);
        var hs =
                properties(
                        "HS256",
                        "",
                        "",
                        Base64.getEncoder().encodeToString(TokenValues.generate().getBytes()));
        var symmetric = keys.keyMaterial(hs, resources, environment("test"));
        var mac =
                new AccessTokens(keys.jwtEncoder(symmetric, hs), hs, Clock.systemUTC())
                        .issue(1, 2, 0, now.plusSeconds(300))
                        .getTokenValue();
        assertThat(keys.jwtDecoder(symmetric, hs).decode(mac).getSubject()).isEqualTo("1");
        assertThatThrownBy(() -> decoder.decode(mac)).isInstanceOf(JwtException.class);
    }

    @Test
    void productionRequiresExternalMatchingKeys(@TempDir Path dir) throws Exception {
        var profile = environment("prod");
        var empty = properties("RS256", "", "", "");
        assertThatThrownBy(() -> keys.keyMaterial(empty, resources, profile))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(
                        () ->
                                keys.keyMaterial(
                                        properties("HS256", "", "", "YQ=="), resources, profile))
                .isInstanceOf(IllegalStateException.class);
        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        var pair = generator.generateKeyPair();
        Path privateKey =
                pem(dir.resolve("private.pem"), "PRIVATE KEY", pair.getPrivate().getEncoded());
        Path publicKey =
                pem(dir.resolve("public.pem"), "PUBLIC KEY", pair.getPublic().getEncoded());
        var production =
                properties(
                        "RS256", privateKey.toUri().toString(), publicKey.toUri().toString(), "");
        assertThat(keys.keyMaterial(production, resources, profile).publicKey())
                .isEqualTo(pair.getPublic());
        pem(publicKey, "PUBLIC KEY", generator.generateKeyPair().getPublic().getEncoded());
        assertThatThrownBy(() -> keys.keyMaterial(production, resources, profile))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> keys.keyMaterial(empty, resources, environment("prod", "dev")))
                .isInstanceOf(IllegalStateException.class);
    }

    private static Path pem(Path path, String label, byte[] value) throws java.io.IOException {
        return Files.writeString(
                path,
                "-----BEGIN "
                        + label
                        + "-----\n"
                        + Base64.getMimeEncoder().encodeToString(value)
                        + "\n-----END "
                        + label
                        + "-----\n");
    }

    private static String encode(
            JwtEncoder encoder,
            String kid,
            String issuer,
            String audience,
            Instant issuedAt,
            Instant expiresAt) {
        return encoder.encode(
                        JwtEncoderParameters.from(
                                JwsHeader.with(SignatureAlgorithm.RS256)
                                        .type("JWT")
                                        .keyId(kid)
                                        .build(),
                                claims(issuer, audience, issuedAt, expiresAt).build()))
                .getTokenValue();
    }

    private static JwtClaimsSet.Builder claims(
            String issuer, String audience, Instant issuedAt, Instant expiresAt) {
        return JwtClaimsSet.builder()
                .issuer(issuer)
                .audience(List.of(audience))
                .subject("1")
                .issuedAt(issuedAt)
                .expiresAt(expiresAt);
    }

    private static SecurityProperties properties(
            String algorithm, String privateKey, String publicKey, String secret) {
        return new SecurityProperties(
                new SecurityProperties.Jwt(
                        algorithm,
                        "issuer",
                        "audience",
                        Duration.ofMinutes(15),
                        Duration.ofDays(7),
                        Duration.ZERO,
                        privateKey,
                        publicKey,
                        secret,
                        "active"),
                null,
                null,
                null,
                new SecurityProperties.Cors(
                        List.of("https://example.test"), List.of(), List.of(), false),
                null,
                null);
    }

    private static MockEnvironment environment(String... profiles) {
        var environment = new MockEnvironment();
        environment.setActiveProfiles(profiles);
        return environment;
    }
}
