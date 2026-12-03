package br.com.stockup.repository;

import br.com.stockup.enums.StatusProduto;
import br.com.stockup.model.Loja;
import br.com.stockup.model.Produto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProdutoRepository extends JpaRepository<Produto, Long> {

    boolean existsByLojaAndReferenciaAndCorAndExcluidoFalse(Loja loja, String referencia, String cor);

    Optional<Produto> findByIdAndExcluidoFalse(Long id);

    Optional<Produto> findByLojaAndReferenciaAndCorAndExcluidoFalse(Loja loja, String referencia, String cor);

    List<Produto> findByLojaIdAndExcluidoFalse(Long lojaId);

    List<Produto> findByLojaIdAndExcluidoFalseAndStatus(Long lojaId, StatusProduto status);

    @Query("""
        SELECT p
        FROM Produto p
        WHERE p.excluido = false
          AND (
                LOWER(p.nome) LIKE LOWER(CONCAT('%', :termo, '%'))
                OR LOWER(p.marca) LIKE LOWER(CONCAT('%', :termo, '%'))
                OR LOWER(p.cor) LIKE LOWER(CONCAT('%', :termo, '%'))
                OR LOWER(p.referencia) LIKE LOWER(CONCAT('%', :termo, '%'))
              )
        """)
    List<Produto> buscarPorTermo(@Param("termo") String termo);

}
