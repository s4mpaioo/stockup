package br.com.stockup.service.impl;

import br.com.stockup.enums.PeriodicidadePagamento;
import br.com.stockup.exception.RegraDeNegocioException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

class CalculadoraParcelas {

    private CalculadoraParcelas() {
    }

    static List<BigDecimal> dividirValor(BigDecimal valorTotal, Integer quantidadeParcelas) {
        BigDecimal valorBase = valorTotal.divide(BigDecimal.valueOf(quantidadeParcelas), 2, RoundingMode.DOWN);

        if (valorBase.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RegraDeNegocioException("O valor é baixo demais para essa quantidade de parcelas.");
        }

        BigDecimal diferenca = valorTotal.subtract(valorBase.multiply(BigDecimal.valueOf(quantidadeParcelas)));
        List<BigDecimal> valores = new ArrayList<>();

        for (int i = 0; i < quantidadeParcelas; i++) {
            BigDecimal valorParcela = valorBase;

            if (i == 0) {
                valorParcela = valorParcela.add(diferenca);
            }

            valores.add(valorParcela);
        }

        return valores;
    }

    static LocalDate calcularVencimento(LocalDate dataBase, PeriodicidadePagamento periodicidade, int quantidadePeriodos) {
        return switch (periodicidade) {
            case SEMANAL -> dataBase.plusWeeks(quantidadePeriodos);
            case QUINZENAL -> dataBase.plusDays(quantidadePeriodos * 15L);
            case MENSAL -> dataBase.plusMonths(quantidadePeriodos);
        };
    }
}
