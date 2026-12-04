package br.com.stockup.repository;

import br.com.stockup.model.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {
    List<Cliente> findByLojaIdAndExcluidoFalse(Long lojaId);

    Optional<Cliente> findByIdAndExcluidoFalse(Long id);
}
