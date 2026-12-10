package com.ravtec.delivery.service;

import com.ravtec.delivery.dto.SolicitacaoTitularResponse;
import com.ravtec.delivery.entity.*;
import com.ravtec.delivery.exception.ConflitoException;
import com.ravtec.delivery.exception.RecursoNaoEncontradoException;
import com.ravtec.delivery.repository.*;
import com.ravtec.delivery.security.IdentidadeAtual;
import java.time.OffsetDateTime;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LgpdService {

    private final ClienteRepository clientes;
    private final EntregaRepository entregas;
    private final PagamentoRepository pagamentos;
    private final SolicitacaoTitularRepository solicitacoes;
    private final IdentidadeAtual identidadeAtual;
    private final AuditoriaService auditoria;
    private final RefreshTokenRepository refreshTokens;
    private final UsuarioRepository usuarios;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Transactional
    public Map<String, Object> exportar(UUID clienteId) {
        var cliente = buscar(clienteId);
        var doCliente = entregas.findByClienteId(clienteId);
        var financeiros = pagamentos.findByEntregaClienteId(clienteId);
        registrar(clienteId, TipoSolicitacaoTitular.EXPORTACAO, null);
        var cadastro = new LinkedHashMap<String, Object>();
        cadastro.put("id", cliente.getId());
        cadastro.put("nome", valor(cliente.getNome()));
        cadastro.put("email", valor(cliente.getEmail()));
        cadastro.put("telefone", valor(cliente.getTelefone()));
        cadastro.put("whatsapp", valor(cliente.getWhatsapp()));
        cadastro.put("documento", valor(cliente.getDocumento()));
        cadastro.put("endereco", valor(cliente.getEndereco()));
        cadastro.put("logradouro", valor(cliente.getLogradouro()));
        cadastro.put("numero", valor(cliente.getNumero()));
        cadastro.put("complemento", valor(cliente.getComplemento()));
        cadastro.put("bairro", valor(cliente.getBairro()));
        cadastro.put("cidade", valor(cliente.getCidade()));
        cadastro.put("estado", valor(cliente.getEstado()));
        cadastro.put("cep", valor(cliente.getCep()));
        cadastro.put("observacoes", valor(cliente.getObservacoes()));
        cadastro.put("semNumero", cliente.isSemNumero());
        return Map.of(
            "geradoEm",
            OffsetDateTime.now().toString(),
            "cliente",
            cadastro,
            "entregas",
            doCliente
                .stream()
                .map(e ->
                    Map.of(
                        "codigo",
                        e.getCodigo(),
                        "status",
                        e.getStatus(),
                        "criadoEm",
                        e.getCriadoEm(),
                        "valorFinal",
                        e.getValorFinal()
                    )
                )
                .toList(),
            "enderecosFrequentes",
            jdbc == null
                ? List.of()
                : jdbc.queryForList(
                      "select apelido,endereco,bairro,cidade,estado,cep,complemento,referencia,contato_nome,contato_telefone from enderecos_cliente where cliente_id=?",
                      clienteId
                  ),
            "mensagensEnviadas",
            jdbc == null || cliente.getUsuario() == null
                ? List.of()
                : jdbc.queryForList(
                      "select conversa_id,sequencia,conteudo,criada_em from mensagens_conversa where autor_id=? order by conversa_id,sequencia",
                      cliente.getUsuario().getId()
                  ),
            "financeiro",
            financeiros
                .stream()
                .map(p ->
                    Map.of(
                        "id",
                        p.getId(),
                        "tipo",
                        p.getTipo(),
                        "valor",
                        p.getValor(),
                        "pagoEm",
                        p.getPagoEm()
                    )
                )
                .toList()
        );
    }

    @Transactional
    public UUID registrar(UUID clienteId, TipoSolicitacaoTitular tipo, String justificativa) {
        var item = new SolicitacaoTitular();
        item.setCliente(buscar(clienteId));
        item.setTipo(tipo);
        item.setJustificativa(limpar(justificativa));
        item.setUsuarioResponsavel(identidadeAtual.usuario());
        solicitacoes.save(item);
        auditoria.registrar(
            "SOLICITACAO_TITULAR_REGISTRADA",
            "CLIENTE",
            clienteId,
            null,
            Map.of("solicitacaoId", item.getId(), "tipo", tipo),
            justificativa
        );
        return item.getId();
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoTitularResponse> listar(boolean encerradas) {
        var status = encerradas
            ? List.of(StatusSolicitacaoTitular.CONCLUIDA, StatusSolicitacaoTitular.RECUSADA)
            : List.of(StatusSolicitacaoTitular.REGISTRADA, StatusSolicitacaoTitular.EM_ANALISE);
        return solicitacoes.findTop200ByStatusInOrderBySolicitadaEmDesc(status)
            .stream().map(this::resposta).toList();
    }

    @Transactional
    public SolicitacaoTitularResponse alterarStatus(UUID id, StatusSolicitacaoTitular status) {
        var pedido = buscarSolicitacao(id);
        exigirAberta(pedido);
        if (status == StatusSolicitacaoTitular.REGISTRADA ||
            (status == StatusSolicitacaoTitular.CONCLUIDA && pedido.getTipo() == TipoSolicitacaoTitular.ANONIMIZACAO)) {
            throw new ConflitoException("Transição inválida para a solicitação de privacidade");
        }
        if (status == pedido.getStatus()) return resposta(pedido);
        var anterior = pedido.getStatus();
        pedido.setStatus(status);
        pedido.setUsuarioResponsavel(identidadeAtual.usuario());
        if (status != StatusSolicitacaoTitular.EM_ANALISE) pedido.setConcluidaEm(OffsetDateTime.now());
        auditoria.registrar("SOLICITACAO_TITULAR_STATUS_ALTERADO", "CLIENTE", pedido.getCliente().getId(),
            Map.of("status", anterior), Map.of("solicitacaoId", id, "status", status), null);
        return resposta(pedido);
    }

    @Transactional
    public void anonimizar(UUID clienteId, String justificativa) {
        anonimizar(clienteId, justificativa, null);
    }

    @Transactional
    public void anonimizar(UUID clienteId, String justificativa, UUID solicitacaoId) {
        if (justificativa == null || justificativa.isBlank() || justificativa.strip().length() > 500) {
            throw new IllegalArgumentException("Informe uma justificativa de até 500 caracteres");
        }
        var cliente = clientes.buscarParaAtualizacao(clienteId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Cliente não encontrado"));
        if (clientes.foiAnonimizado(clienteId)) throw new ConflitoException("O cliente já foi anonimizado");
        var pedido = solicitacaoId == null ? new SolicitacaoTitular() : buscarSolicitacao(solicitacaoId);
        if (solicitacaoId == null) {
            pedido.setCliente(cliente);
            pedido.setTipo(TipoSolicitacaoTitular.ANONIMIZACAO);
            pedido.setJustificativa(justificativa.strip());
        } else {
            exigirAberta(pedido);
            if (!clienteId.equals(pedido.getCliente().getId()) || pedido.getTipo() != TipoSolicitacaoTitular.ANONIMIZACAO) {
                throw new ConflitoException("A solicitação não corresponde à anonimização deste cliente");
            }
        }
        pedido.setStatus(StatusSolicitacaoTitular.CONCLUIDA);
        pedido.setConcluidaEm(OffsetDateTime.now());
        pedido.setUsuarioResponsavel(identidadeAtual.usuario());
        solicitacoes.save(pedido);
        String sufixo = cliente.getId().toString().substring(0, 8);
        cliente.setNome("Cliente anonimizado " + sufixo);
        cliente.setTelefone("0000000000");
        cliente.setWhatsapp(null);
        cliente.setEmail(null);
        cliente.setDocumento(null);
        cliente.setEndereco("Dados anonimizados");
        cliente.setLogradouro("Dados anonimizados");
        cliente.setNumero("S/N");
        cliente.setSemNumero(true);
        cliente.setComplemento(null);
        cliente.setBairro("Não informado");
        cliente.setCidade("Não informado");
        cliente.setEstado(null);
        cliente.setCep(null);
        cliente.setObservacoes(null);
        cliente.setAtivo(false);
        var usuarioVinculado = cliente.getUsuario();
        if (usuarioVinculado != null) {
            var usuarioId = usuarioVinculado.getId();
            var usuario = usuarios.buscarParaAtualizacao(usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado"));
            usuario.setNome(cliente.getNome());
            usuario.setEmail("anon-" + cliente.getId() + "@invalid.local");
            usuario.setAtivo(false);
            usuario.setGoogleSub(null);
            if (jdbc != null) {
                jdbc.update(
                    "update mensagens_conversa set autor_nome=?,conteudo=? where autor_id=?",
                    cliente.getNome(),
                    "[Mensagem anonimizada por solicitação do titular]",
                    usuarioId
                );
                jdbc.update("delete from leituras_conversa where usuario_id=?", usuarioId);
                jdbc.update("delete from notificacoes_internas where usuario_id=?", usuarioId);
                jdbc.update("delete from verificacoes_email where usuario_id=?", usuarioId);
            }
            refreshTokens.revogarAtivosDoUsuario(usuarioId, OffsetDateTime.now());
        }
        if (jdbc != null) jdbc.update("delete from enderecos_cliente where cliente_id=?", clienteId);
        auditoria.registrar(
            "CLIENTE_ANONIMIZADO",
            "CLIENTE",
            clienteId,
            null,
            Map.of("solicitacaoId", pedido.getId()),
            justificativa
        );
    }

    private Cliente buscar(UUID id) {
        return clientes
            .findById(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Cliente não encontrado"));
    }

    private SolicitacaoTitular buscarSolicitacao(UUID id) {
        return solicitacoes.buscarParaAtualizacao(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação de privacidade não encontrada"));
    }

    private void exigirAberta(SolicitacaoTitular pedido) {
        if (pedido.getConcluidaEm() != null || pedido.getStatus() == StatusSolicitacaoTitular.CONCLUIDA ||
            pedido.getStatus() == StatusSolicitacaoTitular.RECUSADA) {
            throw new ConflitoException("A solicitação de privacidade já foi encerrada");
        }
    }

    private SolicitacaoTitularResponse resposta(SolicitacaoTitular pedido) {
        var cliente = pedido.getCliente();
        return new SolicitacaoTitularResponse(pedido.getId(), cliente.getId(), cliente.getNome(), pedido.getTipo(),
            pedido.getStatus(), pedido.getSolicitadaEm(), pedido.getConcluidaEm(), pedido.getJustificativa());
    }

    private String valor(Object value) {
        return value == null ? "" : value.toString();
    }

    private String limpar(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
