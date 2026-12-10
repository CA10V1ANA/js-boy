package com.ravtec.delivery.security;

import com.ravtec.delivery.entity.Usuario;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public class UsuarioPrincipal implements UserDetails {

    private final Usuario usuario;
    private final UUID familiaSessao;

    public UsuarioPrincipal(Usuario usuario) {
        this(usuario, null);
    }

    public UsuarioPrincipal(Usuario usuario, UUID familiaSessao) {
        this.usuario = usuario;
        this.familiaSessao = familiaSessao;
    }

    public UUID getFamiliaSessao() {
        return familiaSessao;
    }

    public UUID getId() {
        return usuario.getId();
    }

    public String getNome() {
        return usuario.getNome();
    }

    public String getEmail() {
        return usuario.getEmail();
    }

    public Usuario getUsuario() {
        return usuario;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        if (usuario.getPerfil() == com.ravtec.delivery.entity.PerfilAcesso.FUNCIONARIO
            && usuario.getEntregador() == null) {
            return List.of();
        }
        return List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getPerfilEfetivo().name()));
    }

    @Override
    public String getPassword() {
        return usuario.getSenhaHash();
    }

    @Override
    public String getUsername() {
        return usuario.getEmail();
    }

    @Override
    public boolean isEnabled() {
        return usuario.isAcessoAtivo();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }
}
