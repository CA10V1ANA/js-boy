package com.ravtec.delivery.service;

import com.ravtec.delivery.entity.PasswordResetToken;
import com.ravtec.delivery.repository.PasswordResetTokenRepository;
import com.ravtec.delivery.entity.PerfilAcesso;
import com.ravtec.delivery.entity.Usuario;
import com.ravtec.delivery.exception.ConflitoException;
import com.ravtec.delivery.exception.RecursoNaoEncontradoException;
import com.ravtec.delivery.repository.RefreshTokenRepository;
import com.ravtec.delivery.repository.UsuarioRepository;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RecuperacaoSenhaService {
    private final UsuarioRepository usuarios;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final LimiteRequisicoesPublicasService limitador;
    private final CadastroClienteService cadastro;
    private final AuditoriaService auditoria;
    private final JdbcTemplate jdbc;
    private final PasswordResetTokenRepository codigos;
    private final TokenSeguroService tokens;

    @Value("${app.security.password-reset.source-max-requests:5}")
    private int limiteOrigem;

    @Value("${app.security.password-reset.global-max-requests:300}")
    private int limiteGlobal;

    @Value("${app.security.password-reset.window-minutes:60}")
    private long minutosJanela;

    @Value("${app.security.password-reset.account-cooldown-seconds:60}")
    private long segundosCooldown;

    @Transactional
    public void solicitar(String email, String origem) {
        var janela = Duration.ofMinutes(minutosJanela);
        limitador.verificar("password-reset-global", "global", limiteGlobal, janela);
        limitador.verificar("password-reset-source", origem, limiteOrigem, janela);
        var agora = OffsetDateTime.now();
        usuarios.findAtivoByEmailParaAtualizacao(email.trim().toLowerCase(Locale.ROOT))
            .filter(this::podeRedefinir)
            .ifPresent(usuario -> jdbc.update("""
                insert into solicitacoes_redefinicao_senha (id, usuario_id, solicitada_em)
                select ?, ?, ? where not exists (
                    select 1 from solicitacoes_redefinicao_senha
                    where usuario_id = ? and solicitada_em > ?
                )
                on conflict (usuario_id) where resolvida_em is null do nothing
                """, UUID.randomUUID(), usuario.getId(), agora, usuario.getId(), agora.minusSeconds(segundosCooldown)));
    }

    @PreAuthorize("hasRole('PROPRIETARIO')")
    @Transactional(readOnly = true)
    public List<SolicitacaoPendente> listarPendentes() {
        return jdbc.query("""
            select s.id, u.perfil = 'CLIENTE' as cliente, u.nome, u.email, coalesce(c.telefone, e.telefone) as telefone, s.solicitada_em
            from solicitacoes_redefinicao_senha s
            join usuarios u on u.id = s.usuario_id
            left join clientes c on c.usuario_id = u.id and u.perfil = 'CLIENTE' and c.ativo
            left join entregadores e on e.usuario_id = u.id and u.perfil in ('ENTREGADOR', 'FUNCIONARIO') and e.ativo
            where s.resolvida_em is null and u.ativo and u.senha_local and (c.id is not null or e.id is not null)
            order by s.solicitada_em desc, s.id
            """,
            (rs, i) -> new SolicitacaoPendente(
                rs.getObject("id", UUID.class), rs.getBoolean("cliente"), rs.getString("nome"), rs.getString("email"), rs.getString("telefone"),
                rs.getObject("solicitada_em", OffsetDateTime.class)
            )
        );
    }

    @PreAuthorize("hasRole('PROPRIETARIO')")
    @Transactional
    public void redefinir(UUID id, String senha) {
        cadastro.validarSenha(senha);
        var usuario = atender(id, PerfilAcesso.ENTREGADOR);
        usuario.setSenhaHash(passwordEncoder.encode(senha));
        refreshTokens.revogarAtivosDoUsuario(usuario.getId(), OffsetDateTime.now());
        auditoria.registrar("SENHA_REDEFINIDA_PELO_PROPRIETARIO", "USUARIO", usuario.getId(), null, null, null);
    }

    public record Autorizacao(String codigo, OffsetDateTime expiraEm) {}

    @PreAuthorize("hasRole('PROPRIETARIO')")
    @Transactional
    public Autorizacao autorizar(UUID id) {
        var usuario = atender(id, PerfilAcesso.CLIENTE);
        var agora = OffsetDateTime.now();
        codigos.invalidar(usuario.getId(), agora);
        var codigo = tokens.gerar();
        var token = new PasswordResetToken();
        token.setUsuario(usuario);
        token.setTokenHash(tokens.hash(codigo));
        token.setExpiraEm(agora.plusMinutes(15));
        codigos.save(token);
        auditoria.registrar("REDEFINICAO_SENHA_AUTORIZADA", "USUARIO", usuario.getId(), null, null, null);
        return new Autorizacao(codigo, token.getExpiraEm());
    }

    @Transactional
    public void concluir(String codigo, String senha, String origem) {
        var janela = Duration.ofMinutes(minutosJanela);
        limitador.verificar("password-reset-confirm-global", "global", limiteGlobal, janela);
        limitador.verificar("password-reset-confirm-source", origem, limiteOrigem, janela);
        cadastro.validarSenha(senha);
        var hash = tokens.hash(codigo);
        var usuario = codigos.buscarUsuarioId(hash)
            .flatMap(usuarios::buscarParaAtualizacao)
            .filter(this::podeRedefinir)
            .filter(u -> u.getPerfilEfetivo() == PerfilAcesso.CLIENTE)
            .orElseThrow(this::codigoInvalido);
        var token = codigos.findByTokenHash(hash)
            .filter(PasswordResetToken::ativo)
            .orElseThrow(this::codigoInvalido);

        var agora = OffsetDateTime.now();
        token.setUsadoEm(agora);
        usuario.setSenhaHash(passwordEncoder.encode(senha));
        refreshTokens.revogarAtivosDoUsuario(usuario.getId(), agora);
        auditoria.registrarRecuperacao(usuario);
    }

    private IllegalArgumentException codigoInvalido() {
        return new IllegalArgumentException("Código inválido ou expirado");
    }

    private Usuario atender(UUID id, PerfilAcesso perfil) {
        var usuariosSolicitantes = jdbc.queryForList(
            "select usuario_id from solicitacoes_redefinicao_senha where id = ?", UUID.class, id
        );
        if (usuariosSolicitantes.isEmpty()) throw new RecursoNaoEncontradoException("Solicitação não encontrada");

        // A solicitação e a redefinição usam a mesma ordem: travam primeiro a conta.
        var usuario = usuarios.buscarParaAtualizacao(usuariosSolicitantes.getFirst())
            .filter(this::podeRedefinir)
            .filter(u -> u.getPerfilEfetivo() == perfil)
            .orElseThrow(() -> new ConflitoException("Esta conta não pode ter a senha redefinida"));

        var agora = OffsetDateTime.now();
        var resolvidas = jdbc.update("""
            update solicitacoes_redefinicao_senha set resolvida_em = ?
            where id = ? and resolvida_em is null
            """, agora, id
        );
        if (resolvidas == 0) throw new ConflitoException("Esta solicitação já foi atendida");

        return usuario;
    }

    private boolean podeRedefinir(Usuario usuario) {
        var perfil = usuario.getPerfilEfetivo();
        return usuario.isSenhaLocal() && usuario.isAcessoAtivo()
            && (perfil == PerfilAcesso.CLIENTE || perfil == PerfilAcesso.ENTREGADOR);
    }

    public record SolicitacaoPendente(
        UUID id, boolean cliente, String nome, String email, String telefone, OffsetDateTime solicitadaEm
    ) {}
}
