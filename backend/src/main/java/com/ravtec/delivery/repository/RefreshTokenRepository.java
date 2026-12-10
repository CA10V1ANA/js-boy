package com.ravtec.delivery.repository;

import com.ravtec.delivery.entity.RefreshToken;
import com.ravtec.delivery.entity.Usuario;
import jakarta.persistence.LockModeType;
import java.time.OffsetDateTime;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {
    Optional<RefreshToken> findByTokenHash(String hash);

    @Query("select r.usuario.id from RefreshToken r where r.tokenHash = :hash")
    Optional<UUID> findUsuarioIdByTokenHash(@Param("hash") String hash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from RefreshToken r join fetch r.usuario where r.tokenHash = :hash")
    Optional<RefreshToken> findByTokenHashParaAtualizacao(@Param("hash") String hash);

    List<RefreshToken> findByFamiliaId(UUID familiaId);

    @Query("""
        select distinct r.usuario from RefreshToken r
        where r.familiaId = :familiaId and r.usuario.id = :usuarioId and r.usuario.email = :email
          and r.revogadoEm is null and r.expiraEm > :agora
        """)
    Optional<Usuario> findUsuarioDaFamiliaAtiva(@Param("usuarioId") UUID usuarioId,
        @Param("email") String email, @Param("familiaId") UUID familiaId, @Param("agora") OffsetDateTime agora);

    boolean existsByUsuarioIdAndRevogadoEmAfterAndSubstituidoPorHashIsNull(UUID usuarioId, OffsetDateTime emitidoEm);

    @Modifying(flushAutomatically = true)
    @Query("update RefreshToken r set r.revogadoEm = :agora where r.usuario.id = :usuarioId and r.revogadoEm is null")
    int revogarAtivosDoUsuario(@Param("usuarioId") UUID usuarioId, @Param("agora") OffsetDateTime agora);

    @Modifying
    @Query("""
        update RefreshToken r set r.revogadoEm = :agora
        where r.usuario.id = :usuarioId and r.familiaId <> :familiaId and r.revogadoEm is null
        """)
    int revogarOutrasSessoes(@Param("usuarioId") UUID usuarioId, @Param("familiaId") UUID familiaId,
        @Param("agora") OffsetDateTime agora);

    @Modifying
    @Query("update RefreshToken r set r.revogadoEm = :agora where r.familiaId = :familiaId and r.revogadoEm is null")
    int revogarFamilia(@Param("familiaId") UUID familiaId, @Param("agora") OffsetDateTime agora);
}
