package br.com.stockup.controller;

import br.com.stockup.dto.request.CadastroDividaDTO;
import br.com.stockup.dto.request.RenegociarDividaDTO;
import br.com.stockup.dto.response.DividaResponseDTO;
import br.com.stockup.service.DividaService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/dividas")
public class DividaController {

    private final DividaService dividaService;

    public DividaController(DividaService dividaService) {
        this.dividaService = dividaService;
    }

    @GetMapping
    public List<DividaResponseDTO> listarDividas(@RequestParam Long lojaId) {
        return dividaService.listarDividas(lojaId);
    }

    @GetMapping("/{id}")
    public DividaResponseDTO buscarDivida(@PathVariable Long id){
        return dividaService.buscarDivida(id);
    }

    @PostMapping("/cadastro")
    public ResponseEntity<Void> cadastrarDivida(@Valid @RequestBody CadastroDividaDTO cadastroDividaDTO) {
        dividaService.cadastrarDivida(cadastroDividaDTO);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/pagar")
    public ResponseEntity<Void> quitarDivida(@PathVariable Long id) {
        dividaService.quitarDivida(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/cancelar")
    public ResponseEntity<Void> cancelarDivida(@PathVariable Long id) {
        dividaService.cancelarDivida(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/reativar")
    public ResponseEntity<Void> reativarDivida(@PathVariable Long id) {
        dividaService.reativarDivida(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/renegociar")
    public ResponseEntity<Void> renegociarDivida(@PathVariable Long id,
                                                 @Valid @RequestBody RenegociarDividaDTO renegociarDividaDTO) {
        dividaService.renegociarDivida(id, renegociarDividaDTO);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/parcelas/{parcelaId}/desfazer-pagamento")
    public ResponseEntity<Void> desfazerPagamento(@PathVariable Long parcelaId) {
        dividaService.desfazerPagamento(parcelaId);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/parcelas/{parcelaId}/pagar")
    public ResponseEntity<Void> pagarParcela(@PathVariable Long parcelaId) {
        dividaService.pagarParcela(parcelaId);
        return ResponseEntity.ok().build();
    }



}
