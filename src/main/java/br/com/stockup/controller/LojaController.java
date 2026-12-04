package br.com.stockup.controller;

import br.com.stockup.dto.request.AlterarLimiteEstoqueDTO;
import br.com.stockup.dto.request.AlterarNomeLojaDTO;
import br.com.stockup.dto.response.LojaResponseDTO;
import br.com.stockup.service.LojaService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/lojas")
public class LojaController {

    private final LojaService lojaService;

    public LojaController(LojaService lojaService) {
        this.lojaService = lojaService;
    }

    @GetMapping("/{id}")
    public LojaResponseDTO buscarLoja(@PathVariable Long id) {
        return lojaService.buscarLoja(id);
    }

    @PutMapping("/{id}/nome")
    public LojaResponseDTO alterarNome(@PathVariable Long id, @Valid @RequestBody AlterarNomeLojaDTO alterarNomeLojaDTO) {
        return lojaService.alterarNome(id, alterarNomeLojaDTO);
    }

    @PutMapping("/{id}/limite-estoque")
    public LojaResponseDTO alterarLimiteEstoque(@PathVariable Long id,
                                                @Valid @RequestBody AlterarLimiteEstoqueDTO alterarLimiteEstoqueDTO) {
        return lojaService.alterarLimiteEstoque(id, alterarLimiteEstoqueDTO);
    }
}
