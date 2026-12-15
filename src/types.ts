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
  versiculoReferencia?: string;
  versiculoTexto?: string;
  segments: SegmentoLegenda[];
};
