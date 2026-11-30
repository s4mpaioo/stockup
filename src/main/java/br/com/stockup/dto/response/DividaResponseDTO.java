package br.com.stockup.dto.response;

import br.com.stockup.enums.PeriodicidadePagamento;
import br.com.stockup.model.Divida;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
public class DividaResponseDTO {
    private Long dividaId;

    private BigDecimal valorTotal;

    private Integer quantidadeParcelas;

    private PeriodicidadePagamento periodicidade;

    private Boolean quitada;

    private Long vendaId;

    private Long clienteId;

    private String clienteNome;

    private Long lojaId;

    private List<ParcelaResponseDTO> parcelas;

    public DividaResponseDTO(Divida divida) {
        this.dividaId = divida.getId();
        this.valorTotal = divida.getValorTotal();
        this.quantidadeParcelas = divida.getQuantidadeParcelas();
        this.periodicidade = divida.getPeriodicidade();
        this.quitada = divida.getQuitada();
        this.parcelas = divida.getParcelas()
                .stream()
                .map(ParcelaResponseDTO::new)
                .toList();

        if (divida.getVenda() != null) {
            this.vendaId = divida.getVenda().getId();
            this.lojaId = divida.getVenda().getLoja().getId();

            if (divida.getVenda().getCliente() != null) {
                this.clienteId = divida.getVenda().getCliente().getId();
                this.clienteNome = divida.getVenda().getCliente().getNome();
            }
        }
    }
}
