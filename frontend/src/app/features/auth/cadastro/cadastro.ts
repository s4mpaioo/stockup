import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TipoLoja } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/http-error';
import { PasswordField } from '../../../shared/password-field/password-field';
import { SENHA_MIN, senhasIguais } from '../../../shared/validators';

type Campo = 'nome' | 'email' | 'nomeLoja' | 'senha' | 'confirmarSenha';

@Component({
  selector: 'app-cadastro',
  imports: [ReactiveFormsModule, RouterLink, PasswordField],
  templateUrl: './cadastro.html',
  styleUrl: './cadastro.css',
})
export class Cadastro {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly senhaMin = SENHA_MIN;
  protected readonly tipos: { valor: TipoLoja; rotulo: string; descricao: string }[] = [
    { valor: 'VAREJO', rotulo: 'Varejo', descricao: 'vende por par' },
    { valor: 'ATACADO', rotulo: 'Atacado', descricao: 'vende por ficha' },
  ];

  /** Regras do CadastroUsuarioDTO, mais o mínimo de 3 letras no nome. */
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      nome: ['', [Validators.required, Validators.maxLength(120), Validators.pattern(/(\p{L}.*){3}/u)]],
      email: ['', [Validators.required, Validators.email]],
      nomeLoja: ['', [Validators.required, Validators.maxLength(100)]],
      tipoLoja: ['VAREJO' as TipoLoja, Validators.required],
      senha: ['', [Validators.required, Validators.minLength(SENHA_MIN)]],
      confirmarSenha: ['', Validators.required],
    },
    { validators: senhasIguais('senha', 'confirmarSenha') },
  );

  /** Explica o tipo escolhido (Varejo vende por par, Atacado por ficha). */
  private readonly tipoEscolhido = toSignal(this.form.controls.tipoLoja.valueChanges, { initialValue: this.form.controls.tipoLoja.value });
  protected dicaTipo(): string {
    const t = this.tipos.find((x) => x.valor === this.tipoEscolhido());
    return t ? `${t.rotulo}: a loja ${t.descricao}.` : '';
  }

  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected invalido(campo: Campo): boolean {
    const c = this.form.controls[campo];
    const tocado = c.touched || c.dirty;
    if (campo === 'confirmarSenha') {
      return tocado && (c.invalid || this.form.hasError('senhasDiferentes'));
    }
    return tocado && c.invalid;
  }

  protected criar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nome, email, nomeLoja, tipoLoja, senha } = this.form.getRawValue();
    const emailLimpo = email.trim().toLowerCase();
    this.erro.set(null);
    this.enviando.set(true);

    this.auth.cadastrar({ nome: nome.trim(), email: emailLimpo, nomeLoja: nomeLoja.trim(), tipoLoja, senha }).subscribe({
      next: () => this.router.navigate(['/verificar-email'], { queryParams: { email: emailLimpo } }),
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível criar a conta. Verifique se o e-mail já está cadastrado.'));
      },
    });
  }
}
