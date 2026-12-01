/**
 * Tipos que espelham os DTOs do backend (br.com.stockup.dto).
 * Manter os nomes iguais aos do Java evita conversões e erros de digitação.
 */

export type TipoLoja = 'VAREJO' | 'ATACADO';

/** LoginUsuarioDTO */
export interface LoginRequest {
  email: string;
  senha: string;
}

/**
 * LoginResponseDTO.
 * `token` ainda não é enviado pelo backend; quando for, o interceptor
 * passa a enviá-lo automaticamente no header Authorization.
 */
export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  /** Adicionados ao LoginResponseDTO: identificam a loja do usuário. */
  lojaId?: number;
  nomeLoja?: string;
  tipoLoja?: TipoLoja;
  token?: string;
}

/**
 * Loja informada manualmente enquanto o backend não envia
 * lojaId / nomeLoja / tipoLoja no LoginResponseDTO.
 */
export interface LojaConfigurada {
  lojaId: number;
  tipoLoja: TipoLoja;
  nomeLoja: string | null;
}

/** CadastroUsuarioDTO */
export interface CadastroRequest {
  nome: string;
  email: string;
  senha: string;
  nomeLoja: string;
  tipoLoja: TipoLoja;
}

/** VerificarEmailDTO e ValidarCodigoDTO */
export interface CodigoRequest {
  email: string;
  codigo: string;
}

/** NovaSenhaDTO */
export interface NovaSenhaRequest extends CodigoRequest {
  novaSenha: string;
  confirmarSenha: string;
}
