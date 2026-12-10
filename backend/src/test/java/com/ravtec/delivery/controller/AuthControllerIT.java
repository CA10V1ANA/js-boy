package com.ravtec.delivery.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.ravtec.delivery.AbstractIntegrationTest;
import com.ravtec.delivery.dto.LoginRequest;
import com.ravtec.delivery.dto.LoginResponse;
import com.ravtec.delivery.dto.StatusRequest;
import com.ravtec.delivery.dto.UsuarioAutenticadoResponse;
import com.ravtec.delivery.entity.PerfilAcesso;
import com.ravtec.delivery.entity.Usuario;
import com.ravtec.delivery.repository.UsuarioRepository;
import com.ravtec.delivery.security.JwtService;
import com.ravtec.delivery.security.UsuarioPrincipal;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

class AuthControllerIT extends AbstractIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwt;

    private static final String OWNER_EMAIL = "owner-auth-it@jsboy.test";
    private static final String OWNER_PASSWORD = "senha-segura-it";

    @BeforeEach
    void prepararProprietario() {
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());

        var usuario = usuarioRepository.findByEmail(OWNER_EMAIL).orElseGet(() -> {
            var novo = new Usuario();
            novo.setNome("Proprietario Integracao");
            novo.setEmail(OWNER_EMAIL);
            return novo;
        });
        usuario.setSenhaHash(passwordEncoder.encode(OWNER_PASSWORD));
        usuario.setPerfil(PerfilAcesso.PROPRIETARIO);
        usuario.setAtivo(true);
        usuarioRepository.saveAndFlush(usuario);
    }

    @Test
    void deveAutenticarUsuarioProprietarioComSucesso() {
        var response = restTemplate.postForEntity(
            "/auth/login",
            new LoginRequest(OWNER_EMAIL, OWNER_PASSWORD),
            LoginResponse.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().token()).isNotBlank();
        assertThat(response.getBody().refreshToken()).isNull();
        assertThat(response.getBody().usuario().email()).isEqualTo(OWNER_EMAIL);

        var cookies = response.getHeaders().get(HttpHeaders.SET_COOKIE);
        assertThat(cookies).isNotNull().anyMatch(c -> c.contains("refresh_token="));
        assertThat(cookies).anyMatch(c -> c.contains("HttpOnly"));
    }

    @Test
    void deveRejeitarLoginComSenhaInvalida() {
        var response = restTemplate.postForEntity(
            "/auth/login",
            new LoginRequest(OWNER_EMAIL, "senha-errada"),
            String.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void deveRejeitarLoginComEmailInexistente() {
        var response = restTemplate.postForEntity(
            "/auth/login",
            new LoginRequest("naoexiste@jsboy.com", "qualquer"),
            String.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void deveRetornarUsuarioAutenticadoComTokenValido() {
        var login = restTemplate.postForEntity(
            "/auth/login",
            new LoginRequest(OWNER_EMAIL, OWNER_PASSWORD),
            LoginResponse.class
        );
        var token = login.getBody().token();

        var headers = new HttpHeaders();
        headers.setBearerAuth(token);
        var response = restTemplate.exchange(
            "/auth/me",
            HttpMethod.GET,
            new HttpEntity<>(headers),
            UsuarioAutenticadoResponse.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().email()).isEqualTo(OWNER_EMAIL);
        assertThat(response.getBody().perfil().name()).isEqualTo("PROPRIETARIO");
    }

    @Test
    void deveRejeitarConsultaDeUsuarioSemToken() {
        var response = restTemplate.getForEntity("/auth/me", String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void trocaDeSenhaPreservaSessaoAtualERevogaAsDemais() {
        var login = new LoginRequest(OWNER_EMAIL, OWNER_PASSWORD);
        var atual = restTemplate.postForEntity("/auth/login", login, LoginResponse.class);
        var outra = restTemplate.postForEntity("/auth/login", login, LoginResponse.class);
        assertThat(atual.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(outra.getStatusCode()).isEqualTo(HttpStatus.OK);

        var autenticacao = new HttpHeaders();
        autenticacao.setBearerAuth(atual.getBody().token());
        var novaSenha = "NovaSenhaSegura21";
        var invalida = restTemplate.postForEntity("/conta/senha",
            new HttpEntity<>(new ContaController.Senha("senha-incorreta", novaSenha), autenticacao), String.class);
        assertThat(invalida.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(invalida.getBody()).contains("Senha atual inválida");
        assertThat(acesso(atual.getBody().token())).isEqualTo(HttpStatus.OK);
        assertThat(acesso(outra.getBody().token())).isEqualTo(HttpStatus.OK);

        var alterada = restTemplate.postForEntity("/conta/senha",
            new HttpEntity<>(new ContaController.Senha(OWNER_PASSWORD, novaSenha), autenticacao), Void.class);
        assertThat(alterada.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(acesso(atual.getBody().token())).isEqualTo(HttpStatus.OK);
        assertThat(acesso(outra.getBody().token())).isEqualTo(HttpStatus.UNAUTHORIZED);

        var cookieAtual = new HttpHeaders();
        cookieAtual.set(HttpHeaders.COOKIE, atual.getHeaders().getFirst(HttpHeaders.SET_COOKIE).split(";", 2)[0]);
        var renovada = restTemplate.postForEntity("/auth/refresh", new HttpEntity<>(cookieAtual), LoginResponse.class);
        assertThat(renovada.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(renovada.getBody().token()).isNotBlank();

        var outroCookie = new HttpHeaders();
        outroCookie.set(HttpHeaders.COOKIE, outra.getHeaders().getFirst(HttpHeaders.SET_COOKIE).split(";", 2)[0]);
        assertThat(restTemplate.postForEntity("/auth/refresh", new HttpEntity<>(outroCookie), String.class)
            .getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void reativacaoNaoRestauraSessoesRevogadas() {
        var usuario = new Usuario();
        usuario.setNome("Titular");
        usuario.setEmail("titular-" + UUID.randomUUID() + "@jsboy.test");
        usuario.setPerfil(PerfilAcesso.PROPRIETARIO);
        usuario.setSenhaHash(passwordEncoder.encode(OWNER_PASSWORD));
        usuario = usuarioRepository.saveAndFlush(usuario);

        var admin = restTemplate.postForEntity("/auth/login",
            new LoginRequest(OWNER_EMAIL, OWNER_PASSWORD), LoginResponse.class);
        var credenciais = new LoginRequest(usuario.getEmail(), OWNER_PASSWORD);
        var titular = restTemplate.postForEntity("/auth/login", credenciais, LoginResponse.class);
        var tokenLegado = jwt.gerarToken(new UsuarioPrincipal(usuario));
        assertThat(acesso(titular.getBody().token())).isEqualTo(HttpStatus.OK);
        assertThat(acesso(tokenLegado)).isEqualTo(HttpStatus.OK);

        var autorizacao = new HttpHeaders();
        autorizacao.setBearerAuth(admin.getBody().token());
        for (boolean ativo : new boolean[] { false, true }) {
            var response = restTemplate.exchange("/usuarios/" + usuario.getId() + "/status",
                HttpMethod.PATCH, new HttpEntity<>(new StatusRequest(ativo), autorizacao), String.class);
            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        }
        assertThat(acesso(titular.getBody().token())).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(acesso(tokenLegado)).isEqualTo(HttpStatus.UNAUTHORIZED);

        var novo = restTemplate.postForEntity("/auth/login", credenciais, LoginResponse.class);
        assertThat(novo.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(acesso(novo.getBody().token())).isEqualTo(HttpStatus.OK);
    }

    private org.springframework.http.HttpStatusCode acesso(String token) {
        var headers = new HttpHeaders();
        headers.setBearerAuth(token);
        return restTemplate.exchange("/auth/me", HttpMethod.GET, new HttpEntity<>(headers), String.class).getStatusCode();
    }

    @Test
    void identidadeAlteradaInvalidaJwtSemErroInterno() {
        var login = restTemplate.postForEntity("/auth/login", new LoginRequest(OWNER_EMAIL, OWNER_PASSWORD), LoginResponse.class);
        var usuario = usuarioRepository.findByEmail(OWNER_EMAIL).orElseThrow();
        usuario.setEmail("alterado-auth-it@example.invalid");
        usuarioRepository.saveAndFlush(usuario);
        try {
            var headers = new HttpHeaders(); headers.setBearerAuth(login.getBody().token());
            var response = restTemplate.exchange("/auth/me", HttpMethod.GET, new HttpEntity<>(headers), String.class);
            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        } finally {
            usuario.setEmail(OWNER_EMAIL); usuarioRepository.saveAndFlush(usuario);
        }
    }

    @Test
    void deveRejeitarImediatamenteJwtEmitidoAntesDaDesativacao() {
        var login = restTemplate.postForEntity(
            "/auth/login", new LoginRequest(OWNER_EMAIL, OWNER_PASSWORD), LoginResponse.class
        );
        var usuario = usuarioRepository.findByEmail(OWNER_EMAIL).orElseThrow();
        usuario.setAtivo(false);
        usuarioRepository.saveAndFlush(usuario);

        var headers = new HttpHeaders();
        headers.setBearerAuth(login.getBody().token());
        var response = restTemplate.exchange(
            "/auth/me", HttpMethod.GET, new HttpEntity<>(headers), String.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void deveRotacionarTokenUsandoCookie() {
        var login = restTemplate.postForEntity(
            "/auth/login", new LoginRequest(OWNER_EMAIL, OWNER_PASSWORD), LoginResponse.class
        );
        var setCookie = login.getHeaders().get(HttpHeaders.SET_COOKIE).get(0);
        var refreshToken = setCookie.split(";")[0].split("=")[1];

        var headers = new HttpHeaders();
        headers.add(HttpHeaders.COOKIE, "refresh_token=" + refreshToken);

        var response = restTemplate.exchange(
            "/auth/refresh", HttpMethod.POST, new HttpEntity<>(null, headers), LoginResponse.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody().token()).isNotBlank();
        assertThat(response.getBody().refreshToken()).isNull();
        assertThat(acesso(response.getBody().token())).isEqualTo(HttpStatus.OK);
        assertThat(acesso(login.getBody().token())).isEqualTo(HttpStatus.OK);

        var newCookies = response.getHeaders().get(HttpHeaders.SET_COOKIE);
        assertThat(newCookies).isNotNull().anyMatch(c -> c.contains("refresh_token="));
    }

    @Test
    void deveFazerLogoutRemovendoCookie() {
        var headers = new HttpHeaders();
        headers.add(HttpHeaders.COOKIE, "refresh_token=fake-token");

        var response = restTemplate.exchange(
            "/auth/logout", HttpMethod.POST, new HttpEntity<>(null, headers), Void.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        var newCookies = response.getHeaders().get(HttpHeaders.SET_COOKIE);
        assertThat(newCookies).isNotNull().anyMatch(c -> c.contains("refresh_token=") && c.contains("Max-Age=0"));
    }
}
