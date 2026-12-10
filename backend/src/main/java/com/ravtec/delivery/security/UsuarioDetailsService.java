package com.ravtec.delivery.security;

import com.ravtec.delivery.repository.RefreshTokenRepository;
import com.ravtec.delivery.repository.UsuarioRepository;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UsuarioDetailsService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;
    private final RefreshTokenRepository refreshTokens;

    @Override
    public UserDetails loadUserByUsername(String username) {
        var email = username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
        return usuarioRepository.findByEmail(email)
            .map(UsuarioPrincipal::new)
            .orElseThrow(() -> new UsernameNotFoundException("Usuario nao encontrado"));
    }

    Optional<UsuarioPrincipal> buscarPrincipal(JwtService.Identidade identidade) {
        if (identidade.familiaSessao() != null) {
            return refreshTokens.findUsuarioDaFamiliaAtiva(identidade.usuarioId(), identidade.email(),
                    identidade.familiaSessao(), OffsetDateTime.now())
                .map(usuario -> new UsuarioPrincipal(usuario, identidade.familiaSessao()));
        }
        // Tokens issued before the session claim remain valid until expiry unless a
        // refresh session was explicitly revoked since issuance. Rotation is not revocation.
        return usuarioRepository.findByEmail(identidade.email())
            .filter(usuario -> usuario.getId().equals(identidade.usuarioId()))
            .filter(usuario -> !refreshTokens.existsByUsuarioIdAndRevogadoEmAfterAndSubstituidoPorHashIsNull(
                usuario.getId(), identidade.emitidoEm()))
            .map(UsuarioPrincipal::new);
    }
}
