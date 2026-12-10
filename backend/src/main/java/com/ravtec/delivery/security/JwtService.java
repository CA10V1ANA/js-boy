package com.ravtec.delivery.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long expirationMinutes;

    public JwtService(
        @Value("${app.security.jwt-secret}") String jwtSecret,
        @Value("${app.security.jwt-expiration-minutes}") long expirationMinutes
    ) {
        if (jwtSecret == null || jwtSecret.isBlank()
            || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET deve possuir pelo menos 32 bytes");
        }
        if (expirationMinutes <= 0 || expirationMinutes > 60) {
            throw new IllegalStateException("Expiracao do JWT deve estar entre 1 e 60 minutos");
        }

        this.secretKey = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
        this.expirationMinutes = expirationMinutes;
    }

    public String gerarToken(UsuarioPrincipal principal) {
        var agora = Instant.now();

        return Jwts.builder()
            .subject(principal.getUsername())
            .claim("uid", principal.getId().toString())
            .claim("nome", principal.getNome())
            .claim("perfil", principal.getUsuario().getPerfilEfetivo().name())
            .claim("sid", principal.getFamiliaSessao() == null ? null : principal.getFamiliaSessao().toString())
            .issuedAt(Date.from(agora))
            .expiration(Date.from(agora.plusSeconds(expirationMinutes * 60)))
            .signWith(secretKey)
            .compact();
    }

    public boolean tokenValido(String token, UserDetails userDetails) {
        var identidade = identificar(token);
        return userDetails instanceof UsuarioPrincipal principal
            && principal.getId().equals(identidade.usuarioId())
            && principal.getUsername().equals(identidade.email());
    }

    Identidade identificar(String token) {
        var dados = Jwts.parser()
            .verifyWith(secretKey)
            .build()
            .parseSignedClaims(token)
            .getPayload();
        var familia = dados.get("sid", String.class);
        return new Identidade(dados.getSubject(), UUID.fromString(dados.get("uid", String.class)),
            familia == null ? null : UUID.fromString(familia),
            dados.getIssuedAt().toInstant().atOffset(ZoneOffset.UTC));
    }

    record Identidade(String email, UUID usuarioId, UUID familiaSessao, OffsetDateTime emitidoEm) {}

}
