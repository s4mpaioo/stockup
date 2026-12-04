package br.com.stockup.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class ProdutoVendidoResponseDTO {
    private Long produtoId;
    private String nome;
    private String referencia;
    private String cor;
    private Integer quantidade;
    private BigDecimal valorTotal;
}
