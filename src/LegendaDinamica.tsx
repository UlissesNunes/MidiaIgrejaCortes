import React from "react";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import {
  Easing,
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { PalavraAlinhada, SegmentoLegenda } from "./types";

const { fontFamily } = loadFont("normal", {
  weights: ["800", "900"],
  subsets: ["latin", "latin-ext"],
});

const COR_DESTAQUE = "#FFD23F";
const COR_TEXTO = "#FFFFFF";
const SAIDA_SEGUNDOS = 0.18;
/** Intervalo máximo entre legendas para considerá-las coladas (sem piscar). */
const COLADO_SEGUNDOS = 0.08;
/** Duração da troca cruzada entre blocos colados. */
const TROCA_SEGUNDOS = 0.14;

const SOMBRA_BASE = "0 4px 12px rgba(0, 0, 0, 0.95), 0 8px 24px rgba(0, 0, 0, 0.75)";
const SOMBRA_ATIVA = `0 0 22px rgba(255, 196, 40, 0.5), ${SOMBRA_BASE}`;

const TERMOS_FORTES = new Set([
  "deus", "senhor", "jesus", "cristo", "espírito", "orar", "oração", "fé",
  "graça", "amor", "vida", "céu", "cruz", "dinheiro", "parafuso", "cuidado",
  "pecado", "perdão", "glória", "bíblia", "palavra", "verdade",
]);

const limpar = (p: string) => p.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

const ehImpacto = (p: string) => {
  const base = limpar(p);
  return base.length > 5 || TERMOS_FORTES.has(base);
};

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

type Props = {
  segments: SegmentoLegenda[];
  /** Faixa de tempo [início, fim] (s) em que a legenda fica oculta (ex.: tela azul). */
  ocultarEntre?: [number, number];
};

const Palavra: React.FC<{
  palavra: PalavraAlinhada;
  tempoAtual: number;
  fps: number;
}> = ({ palavra, tempoAtual, fps }) => {
  const inicio = palavra.start ?? 0;
  const fim = palavra.end ?? inicio;
  const ativa = tempoAtual >= inicio && tempoAtual < fim;
  const falada = tempoAtual >= fim;

  // "pop" rápido quando a palavra começa a ser falada
  const desdeInicio = (tempoAtual - inicio) * fps;
  const pop =
    desdeInicio >= 0
      ? spring({
          frame: desdeInicio,
          fps,
          config: { damping: 12, stiffness: 280, mass: 0.5 },
        })
      : 0;
  // Cor entra no amarelo em ~2 quadros e volta ao branco suavemente ao terminar
  const destaque = ativa
    ? Math.min(1, pop * 1.6)
    : interpolate(tempoAtual, [fim, fim + 0.1], [1, 0], clamp) * (falada ? 1 : 0);
  const escala = 1 + 0.1 * (ativa ? pop : destaque);
  const elevacao = -4 * (ativa ? pop : destaque);

  return (
    <span
      style={{
        display: "inline-block",
        margin: "0 0.05em",
        transformOrigin: "50% 70%",
        transform: `translateY(${elevacao}px) scale(${escala})`,
        color: interpolateColors(destaque, [0, 1], [COR_TEXTO, COR_DESTAQUE]),
        opacity: ativa || falada ? 1 : 0.85,
        fontWeight: ativa || (falada && ehImpacto(palavra.word)) ? 900 : 800,
        textShadow: destaque > 0.5 ? SOMBRA_ATIVA : SOMBRA_BASE,
      }}
    >
      {palavra.word}
    </span>
  );
};

const palavrasDe = (s: SegmentoLegenda): PalavraAlinhada[] =>
  s.words && s.words.length > 0
    ? s.words
    : s.text
        .trim()
        .split(/\s+/)
        .map((word) => ({ word, start: s.start, end: s.end }));

const Bloco: React.FC<{
  segmento: SegmentoLegenda;
  tempoAtual: number;
  fps: number;
  opacidade: number;
  deslocamentoY: number;
  escala: number;
}> = ({ segmento, tempoAtual, fps, opacidade, deslocamentoY, escala }) => (
  <div
    style={{
      position: "absolute",
      bottom: 300,
      left: 80,
      right: 80,
      display: "flex",
      justifyContent: "center",
      pointerEvents: "none",
    }}
  >
    <div
      style={{
        opacity: opacidade,
        transform: `translateY(${deslocamentoY}px) scale(${escala})`,
        maxWidth: 900,
        textAlign: "center",
        fontFamily,
        fontWeight: 800,
        fontSize: 62,
        lineHeight: 1.12,
        letterSpacing: -0.5,
        textTransform: "uppercase",
        WebkitTextStroke: "2px rgba(0, 0, 0, 0.85)",
        paintOrder: "stroke fill",
      }}
    >
      {palavrasDe(segmento).map((p, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          <Palavra palavra={p} tempoAtual={tempoAtual} fps={fps} />
        </React.Fragment>
      ))}
    </div>
  </div>
);

/** Segmento a exibir: o atual ou, num intervalo curto entre legendas coladas, o anterior. */
const encontrarIndice = (segments: SegmentoLegenda[], t: number) => {
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (t >= seg.start && t < seg.end) {
      return i;
    }
    const proximo = segments[i + 1];
    if (
      proximo &&
      t >= seg.end &&
      t < proximo.start &&
      proximo.start - seg.end <= COLADO_SEGUNDOS
    ) {
      return i;
    }
  }
  return -1;
};

export const LegendaDinamica: React.FC<Props> = ({ segments, ocultarEntre }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tempoAtual = frame / fps;

  if (ocultarEntre && tempoAtual >= ocultarEntre[0] && tempoAtual < ocultarEntre[1]) {
    return null;
  }

  const indice = encontrarIndice(segments, tempoAtual);
  if (indice === -1) {
    return null;
  }
  const segmento = segments[indice];
  const anterior = segments[indice - 1];
  const proximo = segments[indice + 1];

  // Entrada: sobe ~18px e cresce de 0.95 para 1 com mola rápida
  const entrada = spring({
    frame: (tempoAtual - segmento.start) * fps,
    fps,
    config: { damping: 16, stiffness: 240, mass: 0.55 },
  });

  // Saída: só esmaece (descendo levemente) se houver pausa real antes da próxima
  const temPausaDepois =
    !proximo || proximo.start - segmento.end > COLADO_SEGUNDOS;
  const saida = temPausaDepois
    ? interpolate(tempoAtual, [segmento.end - SAIDA_SEGUNDOS, segmento.end], [0, 1], {
        ...clamp,
        easing: Easing.in(Easing.quad),
      })
    : 0;

  // Troca cruzada: o bloco anterior colado sobe e some enquanto o novo entra
  const anteriorColado =
    anterior && segmento.start - anterior.end <= COLADO_SEGUNDOS;
  const troca = anteriorColado
    ? interpolate(tempoAtual, [segmento.start, segmento.start + TROCA_SEGUNDOS], [0, 1], {
        ...clamp,
        easing: Easing.out(Easing.quad),
      })
    : 1;

  return (
    <>
      {anteriorColado && troca < 1 && (
        <Bloco
          segmento={anterior}
          tempoAtual={tempoAtual}
          fps={fps}
          opacidade={1 - troca}
          deslocamentoY={-26 * troca}
          escala={1 - 0.03 * troca}
        />
      )}
      <Bloco
        segmento={segmento}
        tempoAtual={tempoAtual}
        fps={fps}
        opacidade={entrada * (1 - saida)}
        deslocamentoY={interpolate(entrada, [0, 1], [18, 0]) + 8 * saida}
        escala={interpolate(entrada, [0, 1], [0.95, 1])}
      />
    </>
  );
};
