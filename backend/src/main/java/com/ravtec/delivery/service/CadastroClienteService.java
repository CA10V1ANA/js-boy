package com.ravtec.delivery.service;

import com.ravtec.delivery.dto.*;
import com.ravtec.delivery.entity.*;
import com.ravtec.delivery.exception.ConflitoException;
import com.ravtec.delivery.mapper.ClienteMapper;
import com.ravtec.delivery.repository.*;
import java.time.*;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CadastroClienteService {

    private final UsuarioRepository usuarios;
    private final ClienteRepository clientes;
    private final ClienteMapper mapper;
    private final ClienteService validacao;
    private final PasswordEncoder encoder;
    private final TokenSeguroService tokens;
    private final GoogleIdentidadeService google;
    private final LimiteRequisicoesPublicasService limitador;

    @Value("${app.bootstrap.owner.require-before-public-signup:false}")
    private boolean exigirProprietario;

    @Transactional
    public void cadastrar(CadastroClienteRequest request, String origem) {
        limitar(origem);
        validarSenha(request.senha());
        criar(request.cliente(), encoder.encode(request.senha()), false, null);
    }

    public void limitar(String origem) {
        limitador.verificar("cadastro-cliente", origem, 5, Duration.ofHours(1));
    }

    private Usuario criar(ClienteRequest c, String hash, boolean verificado, String sub) {
        if (exigirProprietario && !usuarios.existsByPerfilAndAtivoTrue(PerfilAcesso.PROPRIETARIO)) {
            throw new ConflitoException("O cadastro de clientes será liberado após a criação da conta do proprietário.");
        }
        validacao.validarCadastroPublico(c);
        if (c.email() == null || c.email().isBlank()) throw new IllegalArgumentException("Informe o e-mail");
        var enderecoEmail = c.email().trim().toLowerCase(Locale.ROOT);
        if (usuarios.findByEmail(enderecoEmail).isPresent()) throw new ConflitoException(
            "E-mail já cadastrado; entre na conta existente"
        );
        var u = new Usuario();
        u.setNome(c.nome().trim());
        u.setEmail(enderecoEmail);
        u.setSenhaHash(hash);
        u.setPerfil(PerfilAcesso.CLIENTE);
        u.setEmailVerificado(verificado);
        u.setGoogleSub(sub);
        u.setSenhaLocal(sub == null);
        u = usuarios.saveAndFlush(u);
        var cliente = mapper.toEntity(c);
        if (!c.temDetalhesEndereco()) {
            cliente.setCidade("Fortaleza");
            cliente.setEstado("CE");
        }
        cliente.setUsuario(u);
        clientes.saveAndFlush(cliente);
        u.setCliente(cliente);
        return u;
    }

    @Transactional
    public Usuario entrarGoogle(String credencial, ClienteRequest cadastro, String origem) {
        limitador.verificar("google-login", origem, 30, Duration.ofMinutes(1));
        var identidade = google.verificar(credencial);
        var existente = usuarios.findByGoogleSub(identidade.sub());
        if (existente.isPresent()) {
            var u = existente.get();
            if (
                u.getPerfilEfetivo() != PerfilAcesso.CLIENTE || !u.isAcessoAtivo()
            ) throw new BadCredentialsException("Acesso indisponível");
            return u;
        }
        if (usuarios.findByEmail(identidade.email()).isPresent()) throw new ConflitoException(
            "Entre com sua senha e vincule o Google em Minha conta"
        );
        if (cadastro == null) throw new ConflitoException(
            "Complete o cadastro de cliente para continuar com Google",
            "GOOGLE_CADASTRO_NECESSARIO"
        );
        var c = new ClienteRequest(
            cadastro.nome(),
            cadastro.telefone(),
            cadastro.whatsapp(),
            identidade.email(),
            cadastro.documento(),
            cadastro.endereco(),
            cadastro.bairro(),
            cadastro.cidade(),
            cadastro.observacoes(),
            cadastro.cep(),
            cadastro.logradouro(),
            cadastro.numero(),
            cadastro.complemento(),
            cadastro.estado(),
            cadastro.semNumero()
        );
        return criar(c, encoder.encode(tokens.gerar()), true, identidade.sub());
    }

    @Transactional
    public void vincularGoogle(Usuario usuario, String credencial) {
        if (
            usuario.getPerfilEfetivo() != PerfilAcesso.CLIENTE
        ) throw new org.springframework.security.access.AccessDeniedException(
            "Google disponível para clientes"
        );
        var g = google.verificar(credencial);
        if (
            !g.email().equals(usuario.getEmail()) ||
            (usuario.getGoogleSub() != null && !usuario.getGoogleSub().equals(g.sub()))
        ) throw new ConflitoException("Use o Google do mesmo e-mail verificado da conta");
        usuario.setGoogleSub(g.sub());
        usuario.setEmailVerificado(true);
    }

    public void validarSenha(String senha) {
        com.ravtec.delivery.security.PoliticaSenha.validarTamanho(senha, 12);
        if (
            !senha.matches(".*[A-Z].*") || !senha.matches(".*[a-z].*") || !senha.matches(".*\\d.*")
        ) throw new IllegalArgumentException("Use 12 caracteres, com maiúscula, minúscula e número");
    }
}
