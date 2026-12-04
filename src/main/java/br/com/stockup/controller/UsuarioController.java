package br.com.stockup.controller;

import br.com.stockup.dto.request.AlterarSenhaDTO;
import br.com.stockup.dto.request.EditarUsuarioDTO;
import br.com.stockup.dto.request.*;
import br.com.stockup.dto.response.LoginResponseDTO;
import br.com.stockup.service.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping ("/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @PostMapping("/cadastro")
    public void cadastrar(@Valid @RequestBody CadastroUsuarioDTO cadastroUsuarioDTO) {
        usuarioService.cadastrar(cadastroUsuarioDTO);
    }

    @PostMapping("/verificar-email")
    public ResponseEntity<String> verificarEmail(@Valid @RequestBody VerificarEmailDTO verificarEmailDTO) {
        usuarioService.verificarEmail(verificarEmailDTO);
        return ResponseEntity.ok("Email verificado e conta criada com sucesso.");
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginUsuarioDTO loginUsuarioDTO) {
        LoginResponseDTO response = usuarioService.login(loginUsuarioDTO);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<String> logout() {
        SecurityContextHolder.clearContext();
        return ResponseEntity.ok("Logout realizado com sucesso.");
    }

    @PostMapping("/redefinir-senha")
    public ResponseEntity<String> redefinirSenha(@Valid @RequestBody RedefinirSenhaDTO redefinirSenhaDTO) {
        usuarioService.redefinirSenha(redefinirSenhaDTO);
        return ResponseEntity.ok("O código foi enviado para seu email.");
    }

    @PostMapping("/validar-codigo")
    public ResponseEntity<String> validarCodigo(@Valid @RequestBody ValidarCodigoDTO validarCodigo) {
        usuarioService.validarCodigo(validarCodigo);
        return ResponseEntity.ok("Código válido.");
    }

    @PostMapping("/nova-senha")
    public ResponseEntity<String> novaSenha(@Valid @RequestBody NovaSenhaDTO novaSenhaDTO) {
        usuarioService.novaSenha(novaSenhaDTO);
        return ResponseEntity.ok("Senha alterada com sucesso.");
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> editarUsuario(@PathVariable Long id, @Valid @RequestBody EditarUsuarioDTO editarUsuarioDTO) {
        usuarioService.editarUsuario(id, editarUsuarioDTO);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/senha")
    public ResponseEntity<Void> alterarSenha(@PathVariable Long id, @Valid @RequestBody AlterarSenhaDTO alterarSenhaDTO) {
        usuarioService.alterarSenha(id, alterarSenhaDTO);
        return ResponseEntity.ok().build();
    }
}
