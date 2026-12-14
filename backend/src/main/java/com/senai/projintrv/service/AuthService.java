package com.senai.projintrv.service;

import com.senai.projintrv.dto.UsuarioDto;
import com.senai.projintrv.models.PerfilUsuario;
import com.senai.projintrv.models.StatusUsuario;
import com.senai.projintrv.models.Usuario;
import com.senai.projintrv.repository.UsuarioRepository;
import com.senai.projintrv.dto.AuthDto.*;
import com.senai.projintrv.config.ApiException;
import com.senai.projintrv.config.JwtService;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UsuarioRepository repo;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(UsuarioRepository repo, PasswordEncoder encoder, JwtService jwt) {
        this.repo = repo;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    public MensagemResponse cadastrar(CadastroRequest req) {
        String email = req.email().trim().toLowerCase();
        if (req.senha().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A senha é longa demais (limite do BCrypt: 72 bytes).");
        }
        if (repo.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Já existe um cadastro com este e-mail.");
        }
        Usuario u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setSenhaHash(encoder.encode(req.senha()));
        u.setMatricula(vazioParaNulo(req.matricula()));
        u.setTurma(vazioParaNulo(req.turma()));
        u.setPerfil(PerfilUsuario.USER);
        u.setStatus(StatusUsuario.PENDENTE);
        u.setCriadoEm(Datas.agoraUtc());
        repo.save(u);
        return new MensagemResponse("Cadastro recebido! Você poderá entrar assim que o administrador liberar o seu acesso.");
    }

    public LoginResponse entrar(LoginRequest req) {
        Usuario u = repo.findByEmailIgnoreCase(req.email().trim()).orElse(null);
        if (u == null || !encoder.matches(req.senha(), u.getSenhaHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos.");
        }
        if (u.getStatus() == StatusUsuario.PENDENTE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Seu cadastro ainda aguarda a liberação do administrador.");
        }
        if (u.getStatus() == StatusUsuario.BLOQUEADO) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Seu acesso está bloqueado. Fale com o administrador.");
        }
        return new LoginResponse(jwt.gerar(u), "Bearer", jwt.getExpiracaoSegundos(), UsuarioDto.de(u));
    }

    private static String vazioParaNulo(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}