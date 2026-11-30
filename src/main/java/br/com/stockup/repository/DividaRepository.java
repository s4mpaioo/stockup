package br.com.stockup.repository;

import br.com.stockup.model.Divida;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DividaRepository extends JpaRepository<Divida, Long> {

    List<Divida> findByVenda_Loja_Id(Long lojaId);
}
