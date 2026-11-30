package br.com.stockup.dto.response;

import br.com.stockup.enums.Ficha;
import br.com.stockup.enums.StatusProduto;
import br.com.stockup.enums.TipoEstoque;
import br.com.stockup.model.EstoqueProduto;
import br.com.stockup.model.Produto;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
public class EstoqueProdutoResponseDTO {
    private Long estoqueProdutoId;
    private Long produtoId;
    private String nomeProduto;
    private String referencia;
    private String cor;
    private StatusProduto statusProduto;
    private TipoEstoque tipoEstoque;
    private BigDecimal precoCusto;
    private BigDecimal precoVenda;
    private Ficha ficha;
    private Integer quantidadeFichas;
    private List<EstoqueTamanhoResponseDTO> tamanhos;

    public EstoqueProdutoResponseDTO(EstoqueProduto estoqueProduto) {
        Produto produto = estoqueProduto.getProduto();

        this.estoqueProdutoId = estoqueProduto.getId();
        this.produtoId = produto.getId();
        this.nomeProduto = produto.getNome();
        this.referencia = produto.getReferencia();
        this.cor = produto.getCor();
        this.statusProduto = produto.getStatus();
        this.tipoEstoque = estoqueProduto.getTipoEstoque();
        this.precoCusto = estoqueProduto.getPrecoCusto();
        this.precoVenda = estoqueProduto.getPrecoVenda();
        this.ficha = estoqueProduto.getFicha();
        this.quantidadeFichas = estoqueProduto.getQuantidadeFichas();

        this.tamanhos = estoqueProduto.getQuantidadePorTamanho()
                .stream()
                .map(EstoqueTamanhoResponseDTO::new)
                .toList();
    }
}
