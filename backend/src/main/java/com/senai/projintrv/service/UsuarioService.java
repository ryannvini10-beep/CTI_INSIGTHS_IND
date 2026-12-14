package com.senai.projintrv.service;

import com.senai.projintrv.dto.UsuarioDto;
import com.senai.projintrv.models.StatusUsuario;
import com.senai.projintrv.models.Usuario;
import com.senai.projintrv.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UsuarioService {

    @Autowired
    private UsuarioRepository repo;

    @Autowired(required = false)
    private PasswordEncoder passwordEncoder;

    public List<UsuarioDto> listar(StatusUsuario status) {
        List<Usuario> lista = status == null ? repo.findAllByOrderByCriadoEmDesc()
                : repo.findByStatusOrderByCriadoEmDesc(status);
        
        return lista.stream().map(UsuarioDto::de).toList();
    }

    public List<Usuario> listarTodos() {
        return repo.findAll();
    }

    public Usuario buscarPorId(Long id) {
        return repo.findById(id).orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }

    public Usuario salvar(UsuarioDto dto) {
        Usuario usuario = new Usuario();
        usuario.setNome(dto.getNome());
        usuario.setEmail(dto.getEmail());
        if (passwordEncoder != null && dto.getSenha() != null && !dto.getSenha().isBlank()) {
            usuario.setSenhaHash(passwordEncoder.encode(dto.getSenha())); // Corrigido para setSenhaHash
        }
        return repo.save(usuario);
    }

    public Usuario atualizar(Long id, UsuarioDto dto) {
        Usuario usuario = buscarPorId(id);
        usuario.setNome(dto.getNome());
        usuario.setEmail(dto.getEmail());
        return repo.save(usuario);
    }

    public UsuarioDto alterarStatus(Long id, StatusUsuario status, Usuario adminAtual) {
        Usuario usuario = buscarPorId(id);
        usuario.setStatus(status);
        repo.save(usuario);
        return UsuarioDto.de(usuario);
    }

    public Usuario atual(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new RuntimeException("Usuário não autenticado");
        }
        String email = authentication.getName();
        return repo.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Usuário atual não encontrado"));
    }

    public void excluir(Long id) {
        repo.deleteById(id);
    }
}