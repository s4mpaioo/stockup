export const MODELOS: [string, string][] = [
  ['RASTEIRINHA', 'Rasteirinha'],
  ['SAPATILHA', 'Sapatilha'],
  ['SALTO_BLOCO', 'Salto bloco'],
  ['SALTO_FINO', 'Salto fino'],
  ['INFANTIL', 'Infantil'],
  ['TENIS', 'Tênis'],
  ['BOTA', 'Bota'],
  ['CHINELO', 'Chinelo'],
  ['CROCS', 'Crocs'],
  ['PAPETE', 'Papete'],
  ['MULE', 'Mule'],
  ['MOCASSIM', 'Mocassim'],
];
export const FICHAS = ['F6', 'F8', 'F10', 'F12', 'F15', 'F18', 'F20', 'F24'];
export const TAMANHOS = Array.from({ length: 27 }, (_, i) => `N${18 + i}`);
export const TAMANHOS_EDICAO = TAMANHOS.slice(15);
export const padronizar = (texto: string) => texto.trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR');
export const paresDaFicha = (ficha: string) => Number(ficha.slice(1));
