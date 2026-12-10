package com.ravtec.delivery.service;

import com.ravtec.delivery.dto.*;
import com.ravtec.delivery.entity.*;
import com.ravtec.delivery.repository.RefreshTokenRepository;
import com.ravtec.delivery.repository.UsuarioRepository;
import com.ravtec.delivery.security.*;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {
    private final RefreshTokenRepository repository;
    private final UsuarioRepository usuarios;
    private final TokenSeguroService tokens;
    private final JwtService jwtService;
    @Value("${app.security.refresh-days:30}") private long dias;

    @Transactional
    public LoginResponse emitir(Usuario usuario) {
        var atual = usuarios.buscarParaAtualizacao(usuario.getId())
            .orElseThrow(() -> new BadCredentialsException("Sessao invalida"));
        if (!atual.isAcessoAtivo() || !Objects.equals(atual.getSenhaHash(), usuario.getSenhaHash())) {
            throw new BadCredentialsException("Sessao invalida");
        }
        return emitir(atual, UUID.randomUUID());
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public LoginResponse rotacionar(String token) {
        var atual = buscarTokenParaAtualizacao(token)
            .orElseThrow(() -> new BadCredentialsException("Sessao invalida"));
        if (!atual.ativo()) {
            repository.revogarFamilia(atual.getFamiliaId(), OffsetDateTime.now());
            throw new BadCredentialsException("Sessao invalida");
        }
        atual.setRevogadoEm(OffsetDateTime.now());
        var resposta = emitir(atual.getUsuario(), atual.getFamiliaId());
        atual.setSubstituidoPorHash(tokens.hash(resposta.refreshToken()));
        return resposta;
    }

    @Transactional
    public void revogar(String token) {
        buscarTokenParaAtualizacao(token)
            .ifPresent(item -> repository.revogarFamilia(item.getFamiliaId(), OffsetDateTime.now()));
    }

    private Optional<RefreshToken> buscarTokenParaAtualizacao(String token) {
        var hash = tokens.hash(token);
        // Lock the user first, as password changes do, before updating a token row.
        return repository.findUsuarioIdByTokenHash(hash)
            .flatMap(usuarios::buscarParaAtualizacao)
            .flatMap(usuario -> repository.findByTokenHashParaAtualizacao(hash));
    }

    @Transactional
    public void revogarUsuario(UUID usuarioId) {
        repository.revogarAtivosDoUsuario(usuarioId, OffsetDateTime.now());
    }

    @Transactional
    public void revogarOutrasSessoes(UUID usuarioId, UUID familiaPreservada) {
        if (familiaPreservada == null) {
            revogarUsuario(usuarioId);
        } else {
            repository.revogarOutrasSessoes(usuarioId, familiaPreservada, OffsetDateTime.now());
        }
    }

    private LoginResponse emitir(Usuario usuario, UUID familia) {
        String refresh = tokens.gerar();
        var entidade = new RefreshToken();
        entidade.setUsuario(usuario); entidade.setTokenHash(tokens.hash(refresh));
        entidade.setFamiliaId(familia); entidade.setExpiraEm(OffsetDateTime.now().plusDays(dias));
        repository.save(entidade);
        return new LoginResponse(jwtService.gerarToken(new UsuarioPrincipal(usuario, familia)), refresh,
            UsuarioAutenticadoResponse.from(usuario));
    }
}
