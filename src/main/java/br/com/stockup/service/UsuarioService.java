package br.com.stockup.service;

import br.com.stockup.dto.request.AlterarSenhaDTO;
import br.com.stockup.dto.request.EditarUsuarioDTO;
import br.com.stockup.dto.request.*;
import br.com.stockup.dto.response.LoginResponseDTO;

public interface UsuarioService {

    void cadastrar(CadastroUsuarioDTO cadastroUsuarioDTO);

    void verificarEmail(VerificarEmailDTO verificarEmailDTO);

    public LoginResponseDTO login(LoginUsuarioDTO loginUsuarioDTO);

    void redefinirSenha(RedefinirSenhaDTO redefinirSenhaDTO);

    void validarCodigo(ValidarCodigoDTO validarCodigoDTO);

    void novaSenha(NovaSenhaDTO novaSenhaDTO);

    void editarUsuario(Long id, EditarUsuarioDTO editarUsuarioDTO);

    void alterarSenha(Long id, AlterarSenhaDTO alterarSenhaDTO);
}
