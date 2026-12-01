import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TipoLoja } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';
import { LojaApi } from '../../core/api/loja-api.service';
import { mensagemDeErro } from '../../core/http-error';

/**
 * PROVISÓRIO — o backend ainda não informa a loja do usuário no login.
 * Aqui o usuário informa o ID da loja uma vez; o front confere se o ID existe
 * chamando GET /vendas?lojaId= (o backend responde erro quando a loja não existe).
 * Quando o LoginResponseDTO passar a trazer lojaId, esta tela deixa de aparecer.
 */
@Component({
  selector: 'app-configurar-loja',
  imports: [ReactiveFormsModule],
  templateUrl: './configurar-loja.html',
  styleUrl: './configurar-loja.css',
})
export class ConfigurarLoja {
  private readonly auth = inject(AuthService);
  private readonly api = inject(LojaApi);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    lojaId: [this.auth.lojaId() ?? (null as number | null), [Validators.required, Validators.min(1)]],
    tipoLoja: [(this.auth.tipoLoja() ?? 'VAREJO') as TipoLoja, Validators.required],
    nomeLoja: [this.auth.nomeLoja() ?? ''],
  });

  protected readonly conferindo = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { lojaId, tipoLoja, nomeLoja } = this.form.getRawValue();
    this.erro.set(null);
    this.conferindo.set(true);

    // confere se a loja existe antes de salvar
    this.api.vendas(lojaId!).subscribe({
      next: () => {
        this.auth.configurarLoja({ lojaId: lojaId!, tipoLoja, nomeLoja: nomeLoja.trim() || null });
        this.router.navigate(['/app']);
      },
      error: (e) => {
        this.conferindo.set(false);
        this.erro.set(mensagemDeErro(e, `Não encontramos a loja com ID ${lojaId}. Confira o número e tente de novo.`));
      },
    });
  }
}
