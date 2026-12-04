package br.com.stockup.service.impl;

import br.com.stockup.dto.request.AlterarLimiteEstoqueDTO;
import br.com.stockup.dto.request.AlterarNomeLojaDTO;
import br.com.stockup.dto.response.LojaResponseDTO;
import br.com.stockup.exception.RegraDeNegocioException;
import br.com.stockup.model.Loja;
import br.com.stockup.repository.LojaRepository;
import br.com.stockup.service.LojaService;
import org.springframework.stereotype.Service;

@Service
public class LojaServiceImpl implements LojaService {

    private final LojaRepository lojaRepository;

    public LojaServiceImpl(LojaRepository lojaRepository) {
        this.lojaRepository = lojaRepository;
    }

    @Override
    public LojaResponseDTO buscarLoja(Long id) {
        return new LojaResponseDTO(buscarEntidade(id));
    }

    @Override
    public LojaResponseDTO alterarNome(Long id, AlterarNomeLojaDTO alterarNomeLojaDTO) {
        Loja loja = buscarEntidade(id);
        String novoNome = alterarNomeLojaDTO.getNome().trim();

        if (loja.getAlteracoesNomeRestantes() <= 0) {
            throw new RegraDeNegocioException("Você já usou as 2 alterações do nome da loja.");
        }

        if (novoNome.equals(loja.getNome())) {
            throw new RegraDeNegocioException("O nome é igual ao atual.");
        }

        loja.setNome(novoNome);
        loja.setAlteracoesNomeRestantes(loja.getAlteracoesNomeRestantes() - 1);

        return new LojaResponseDTO(lojaRepository.save(loja));
    }

    @Override
    public LojaResponseDTO alterarLimiteEstoque(Long id, AlterarLimiteEstoqueDTO alterarLimiteEstoqueDTO) {
        Loja loja = buscarEntidade(id);
        loja.setLimiteEstoqueBaixo(alterarLimiteEstoqueDTO.getLimiteEstoqueBaixo());

        return new LojaResponseDTO(lojaRepository.save(loja));
    }

    private Loja buscarEntidade(Long id) {
        return lojaRepository.findById(id)
                .orElseThrow(() -> new RegraDeNegocioException("Loja não encontrada."));
    }
}
