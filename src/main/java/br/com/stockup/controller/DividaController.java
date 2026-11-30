package br.com.stockup.controller;

import br.com.stockup.dto.response.DividaResponseDTO;
import br.com.stockup.service.DividaService;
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

    @PutMapping("/parcelas/{parcelaId}/pagar")
    public ResponseEntity<Void> pagarParcela(@PathVariable Long parcelaId) {
        dividaService.pagarParcela(parcelaId);
        return ResponseEntity.ok().build();
    }



}
