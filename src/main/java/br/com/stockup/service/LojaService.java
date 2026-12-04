package br.com.stockup.service;

import br.com.stockup.dto.request.AlterarLimiteEstoqueDTO;
import br.com.stockup.dto.request.AlterarNomeLojaDTO;
import br.com.stockup.dto.response.LojaResponseDTO;

public interface LojaService {
    LojaResponseDTO buscarLoja(Long id);

    LojaResponseDTO alterarNome(Long id, AlterarNomeLojaDTO alterarNomeLojaDTO);

    LojaResponseDTO alterarLimiteEstoque(Long id, AlterarLimiteEstoqueDTO alterarLimiteEstoqueDTO);
}
