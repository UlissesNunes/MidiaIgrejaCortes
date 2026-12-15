export type PalavraAlinhada = {
  word: string;
  start?: number;
  end?: number;
  score?: number;
};

export type SegmentoLegenda = {
  start: number;
  end: number;
  text: string;
  words?: PalavraAlinhada[];
};

export type DadosCorte = {
  sourceFile?: string;
  audioFile?: string;
  musicaFile?: string;
  musicaVolume?: number;
  /** Logo em public/assets/ exibida num canto durante a pregação. */
  logoFile?: string;
  /** Duração do corte em segundos; define durationInFrames via calculateMetadata. */
  duracaoSegundos?: number;
  /** Faixa (em segundos) com tela azul em tela cheia exibindo a fala em letras grandes. */
  telaAzul?: { inicio: number; fim: number };
  versiculoReferencia?: string;
  versiculoTexto?: string;
  segments: SegmentoLegenda[];
};
