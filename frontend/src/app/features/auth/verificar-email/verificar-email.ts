import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/http-error';
import { CODIGO_TAMANHO, normalizarCodigo } from '../../../shared/validators';

/** Confirma a conta com o código de 6 dígitos enviado após o cadastro. */
@Component({
  selector: 'app-verificar-email',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './verificar-email.html',
})
export class VerificarEmail {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly tamanho = CODIGO_TAMANHO;
  private readonly emailDaUrl = inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '';

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: [this.emailDaUrl, [Validators.required, Validators.email]],
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  /** Se o e-mail veio do cadastro, não precisamos pedir de novo. */
  protected readonly emailConhecido = !!this.emailDaUrl;
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected invalido(campo: 'email' | 'codigo'): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected aoDigitarCodigo(evento: Event): void {
    const el = evento.target as HTMLInputElement;
    const limpo = normalizarCodigo(el.value);
    if (limpo !== el.value) el.value = limpo;
    this.form.controls.codigo.setValue(limpo);
  }

  protected verificar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, codigo } = this.form.getRawValue();
    this.erro.set(null);
    this.enviando.set(true);

    this.auth.verificarEmail({ email: email.trim().toLowerCase(), codigo }).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams: { verificado: 1, email } }),
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e, 'Código inválido ou expirado. Confira o código enviado ao seu e-mail.'));
      },
    });
  }
}
