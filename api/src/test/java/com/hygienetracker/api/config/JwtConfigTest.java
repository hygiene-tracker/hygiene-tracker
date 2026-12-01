package com.hygienetracker.api.config;

import javax.crypto.SecretKey;

import com.hygienetracker.api.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtException;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtConfigTest {

    private UserRepository users;
    private JwtDecoder decoder;
    private JwtEncoder encoder;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);

        JwtConfig config = new JwtConfig();
        SecretKey key = JwtConfig.signingKey(
                "test-secret-key-that-is-at-least-32-bytes-long");

        encoder = config.jwtEncoder(key);
        decoder = config.jwtDecoder(key, users);
    }

    @Test
    void acceptsTokenWhenUserExists() {
        when(users.existsById(1L)).thenReturn(true);

        String token = createToken("1");

        Jwt decoded = decoder.decode(token);

        assertThat(decoded.getSubject()).isEqualTo("1");
    }

    @Test
    void rejectsTokenWhenUserDoesNotExist() {
        when(users.existsById(1L)).thenReturn(false);

        String token = createToken("1");

        assertThatThrownBy(() -> decoder.decode(token))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void rejectsTokenWithMalformedUserId() {
        String token = createToken("not-a-user-id");

        assertThatThrownBy(() -> decoder.decode(token))
                .isInstanceOf(JwtException.class);
    }

    private String createToken(String subject) {
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JwtConfig.ISSUER)
                .issuedAt(now)
                .expiresAt(now.plusSeconds(3600))
                .subject(subject)
                .claim("roles", List.of("USER"))
                .build();

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();

        return encoder.encode(
                JwtEncoderParameters.from(header, claims)
        ).getTokenValue();
    }
}