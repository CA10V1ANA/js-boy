package com.ravtec.delivery.repository;

import com.ravtec.delivery.entity.Cliente;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClienteRepository extends JpaRepository<Cliente, UUID> {
    List<Cliente> findByNomeContainingIgnoreCaseOrTelefoneContainingIgnoreCase(String nome, String telefone);
    long countByAtivoTrue();
    Optional<Cliente> findByUsuarioId(UUID usuarioId);
    Optional<Cliente> findByUsuarioIdAndAtivoTrue(UUID usuarioId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select c from Cliente c where c.usuario.id = :usuarioId and c.ativo = true")
    Optional<Cliente> buscarAtivoPorUsuarioParaAtualizacao(@org.springframework.data.repository.query.Param("usuarioId") UUID usuarioId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select c from Cliente c where c.id = :id")
    Optional<Cliente> buscarParaAtualizacao(@org.springframework.data.repository.query.Param("id") UUID id);

    @org.springframework.data.jpa.repository.Query("""
        select (count(s) > 0) from SolicitacaoTitular s where s.cliente.id = :id
        and s.tipo = com.ravtec.delivery.entity.TipoSolicitacaoTitular.ANONIMIZACAO
        and s.status = com.ravtec.delivery.entity.StatusSolicitacaoTitular.CONCLUIDA
        """)
    boolean foiAnonimizado(@org.springframework.data.repository.query.Param("id") UUID id);
    boolean existsByDocumento(String documento);
    boolean existsByDocumentoAndIdNot(String documento, UUID id);
}
