import React from "react";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { PalavraAlinhada, SegmentoLegenda } from "./types";

const { fontFamily } = loadFont("normal", {
  weights: ["700", "800", "900"],
  subsets: ["latin", "latin-ext"],
});

const COR_DESTAQUE = "#FFD23F";
const COR_TEXTO = "#FFFFFF";
const SAIDA_SEGUNDOS = 0.18;

type Props = {
  segments: SegmentoLegenda[];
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
          config: { damping: 14, stiffness: 220, mass: 0.6 },
        })
      : 0;
  const escala = ativa ? interpolate(pop, [0, 1], [1, 1.06]) : 1;

  return (
    <span
      style={{
        display: "inline-block",
        margin: "0 0.06em",
        transformOrigin: "50% 60%",
        transform: `scale(${escala})`,
        color: ativa ? COR_DESTAQUE : COR_TEXTO,
        opacity: ativa || falada ? 1 : 0.72,
        textShadow: ativa
          ? "0 0 18px rgba(255, 210, 63, 0.45), 0 3px 8px rgba(0,0,0,0.6)"
          : "0 3px 8px rgba(0,0,0,0.6)",
      }}
    >
      {palavra.word}
    </span>
  );
};

export const LegendaDinamica: React.FC<Props> = ({ segments }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tempoAtual = frame / fps;

  const indice = segments.findIndex(
    (seg) => tempoAtual >= seg.start && tempoAtual < seg.end
  );
  if (indice === -1) {
    return null;
  }
  const segmento = segments[indice];
  const proximo = segments[indice + 1];

  // Entrada: sobe e aparece suavemente
  const entrada = spring({
    frame: (tempoAtual - segmento.start) * fps,
    fps,
    config: { damping: 18, stiffness: 160, mass: 0.7 },
  });

  // Saída: só esmaece se houver pausa antes da próxima legenda
  const temPausaDepois = !proximo || proximo.start - segmento.end > 0.05;
  const saida = temPausaDepois
    ? interpolate(
        tempoAtual,
        [segmento.end - SAIDA_SEGUNDOS, segmento.end],
        [1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      )
    : 1;

  const palavras: PalavraAlinhada[] =
    segmento.words && segmento.words.length > 0
      ? segmento.words
      : segmento.text
          .trim()
          .split(/\s+/)
          .map((word) => ({ word, start: segmento.start, end: segmento.end }));

  return (
    <div
      style={{
        position: "absolute",
        bottom: 300,
        left: 70,
        right: 70,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          opacity: entrada * saida,
          transform: `translateY(${interpolate(entrada, [0, 1], [26, 0])}px) scale(${interpolate(entrada, [0, 1], [0.94, 1])})`,
          backgroundColor: "rgba(8, 10, 16, 0.62)",
          padding: "14px 22px",
          borderRadius: 16,
          maxWidth: 900,
          textAlign: "center",
          fontFamily,
          fontWeight: 800,
          fontSize: 58,
          lineHeight: 1.18,
          letterSpacing: -0.5,
          textTransform: "uppercase",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
        }}
      >
        {palavras.map((p, i) => (
          <React.Fragment key={i}>
            {i > 0 && " "}
            <Palavra palavra={p} tempoAtual={tempoAtual} fps={fps} />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
