package com.ravtec.delivery.service;

import com.ravtec.delivery.entity.*;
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

    @Transactional
    public void anonimizar(UUID clienteId, String justificativa) {
        if (justificativa == null || justificativa.isBlank()) {
            throw new IllegalArgumentException("Justificativa obrigatoria");
        }
        var cliente = buscar(clienteId);
        var pedido = new SolicitacaoTitular();
        pedido.setCliente(cliente);
        pedido.setTipo(TipoSolicitacaoTitular.ANONIMIZACAO);
        pedido.setStatus(StatusSolicitacaoTitular.CONCLUIDA);
        pedido.setConcluidaEm(OffsetDateTime.now());
        pedido.setJustificativa(justificativa.trim());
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
        if (cliente.getUsuario() != null) {
            cliente.getUsuario().setNome(cliente.getNome());
            cliente.getUsuario().setEmail("anon-" + cliente.getId() + "@invalid.local");
            cliente.getUsuario().setAtivo(false);
            cliente.getUsuario().setGoogleSub(null);
            if (jdbc != null) {
                var usuarioId = cliente.getUsuario().getId();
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
            refreshTokens.revogarAtivosDoUsuario(cliente.getUsuario().getId(), OffsetDateTime.now());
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

    private String valor(Object value) {
        return value == null ? "" : value.toString();
    }

    private String limpar(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
