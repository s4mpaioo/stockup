package br.com.stockup.dto.response;

import br.com.stockup.enums.StatusParcela;
import br.com.stockup.model.Parcela;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
public class ParcelaResponseDTO {
    private Long id;

    private Integer numero;

    private BigDecimal valor;

    private LocalDate dataVencimento;

    private StatusParcela statusParcela;

    private Long dividaId;

    private LocalDate dataPagamento;

    public ParcelaResponseDTO(Parcela parcela){
        this.id = parcela.getId();
        this.numero = parcela.getNumero();
        this.valor = parcela.getValor();
        this.dataVencimento = parcela.getDataVencimento();
        this.statusParcela = parcela.getStatusParcela();
        this.dividaId = parcela.getDivida().getId();
        this.dataPagamento = parcela.getDataPagamento();
    }
}
