package com.senai.projintrv.dto;

import com.senai.projintrv.models.Usuario;

public class UsuarioDto {

    private Long id;
    private String nome;
    private String login;
    private String email;
    private String senha;

    public UsuarioDto() {
    }

    public static UsuarioDto de(Usuario usuario) {
        UsuarioDto dto = new UsuarioDto();
        dto.setId(usuario.getId());
        dto.setNome(usuario.getNome());
        dto.setLogin(usuario.getEmail() != null ? usuario.getEmail() : usuario.getNome());
        dto.setEmail(usuario.getEmail());
        return dto;
    }

    // Getters e Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }

    public String getLogin() { return login; }
    public void setLogin(String login) { this.login = login; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getSenha() { return senha; }
    public void setSenha(String senha) { this.senha = senha; }
}