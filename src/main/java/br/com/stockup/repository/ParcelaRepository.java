package br.com.stockup.repository;

import br.com.stockup.model.Parcela;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ParcelaRepository extends JpaRepository<Parcela, Long> {
    List<Parcela> findByDividaId(Long dividaId);
    List<Parcela> findByDivida_Venda_Loja_Id(Long lojaId);
    List<Parcela> findByPagaFalseAndDataVencimentoBefore(LocalDate dataVencimento);
}
