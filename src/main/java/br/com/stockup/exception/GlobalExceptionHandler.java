package br.com.stockup.exception;

import br.com.stockup.dto.response.ErroResponseDTO;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RegraDeNegocioException.class)
    public ResponseEntity<ErroResponseDTO> tratarRegraDeNegocio(RegraDeNegocioException exception) {
        ErroResponseDTO erro = new ErroResponseDTO();
        erro.setStatus(HttpStatus.BAD_REQUEST.value());
        erro.setMensagem(exception.getMessage());

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(erro);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErroResponseDTO> tratarErroDeValidacao(MethodArgumentNotValidException exception) {
        ErroResponseDTO erro = new ErroResponseDTO();

        erro.setStatus(HttpStatus.BAD_REQUEST.value());
        erro.setMensagem(exception.getBindingResult()
                .getFieldErrors()
                .get(0)
                .getDefaultMessage()
        );

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(erro);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErroResponseDTO> tratarCorpoInvalido(HttpMessageNotReadableException exception) {
        ErroResponseDTO erro = new ErroResponseDTO();

        erro.setStatus(HttpStatus.BAD_REQUEST.value());
        erro.setMensagem("Requisição inválida, verifique os dados enviados.");

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(erro);
    }
}
