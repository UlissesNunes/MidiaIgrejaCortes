import React from "react";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { PalavraAlinhada, SegmentoLegenda } from "./types";

const { fontFamily } = loadFont("normal", {
  weights: ["800", "900"],
  subsets: ["latin", "latin-ext"],
});

// Azul um pouco mais escuro que a versão anterior (#1636E8), ainda vibrante
const AZUL = "#1230CF";
const AZUL_ESCURO = "#081A80";
const AZUL_GUIA = "#3552FF"; // camada clara que antecede o painel na entrada
const COR_DESTAQUE = "#FFD23F";
const ENTRADA_SEG = 0.5;
const SAIDA_SEG = 0.38;
const TROCA_SEG = 0.18;
/** Respiro após a última palavra falada antes de o painel descer. */
const RESPIRO_SEG = 0.22;
/** Tolerância para incluir frases que começam um pouco antes da faixa. */
const TOLERANCIA_INICIO = 0.5;
/** Tolerância para frases que terminam um pouco depois do limite da faixa. */
const TOLERANCIA_FIM = 0.3;

type Props = {
  inicio: number;
  fim: number;
  segments: SegmentoLegenda[];
};

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** Frases exibidas na tela azul: as que cabem dentro da faixa [inicio, fim]. */
export const segmentosNaFaixa = (
  segments: SegmentoLegenda[],
  inicio: number,
  fim: number
) =>
  segments.filter(
    (s) => s.start >= inicio - TOLERANCIA_INICIO && s.end <= fim + TOLERANCIA_FIM
  );

const fimDaFala = (s: SegmentoLegenda) =>
  s.words && s.words.length > 0 ? s.words[s.words.length - 1].end ?? s.end : s.end;

/**
 * Instante em que o painel começa a descer: logo após a última palavra + respiro.
 * `fim` é o limite da faixa (o painel termina de descer até lá, se a fala permitir);
 * nunca desce antes de a última palavra terminar.
 */
export const inicioSaidaTelaAzul = (
  segments: SegmentoLegenda[],
  inicio: number,
  fim: number
) => {
  const blocos = segmentosNaFaixa(segments, inicio, fim);
  if (blocos.length === 0) {
    return fim - SAIDA_SEG;
  }
  return Math.max(...blocos.map(fimDaFala)) + RESPIRO_SEG;
};

export const DURACAO_SAIDA_TELA_AZUL = SAIDA_SEG;

const PalavraGrande: React.FC<{
  palavra: PalavraAlinhada;
  t: number;
  aparece: number;
  fps: number;
}> = ({ palavra, t, aparece, fps }) => {
  const inicio = Math.max(palavra.start ?? 0, aparece);
  const fim = palavra.end ?? inicio;
  const ativa = t >= (palavra.start ?? 0) && t < fim;
  const falada = t >= fim;

  const p = spring({
    frame: (t - inicio) * fps,
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.55 },
  });
  // Marcador amarelo sob a palavra ativa: cresce ao entrar e recolhe ao terminar
  const marcadorSaida = interpolate(t, [fim, fim + 0.12], [1, 0], clamp);
  const marcador = ativa || t < fim + 0.12 ? Math.min(p, 1) * marcadorSaida : 0;

  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        margin: "0 0.1em",
        // Palavras ainda não faladas ficam esmaecidas (bloco já nasce centrado)
        // (sem blur: só opacidade/transform, que renderizam leve)
        opacity: interpolate(p, [0, 1], [0.2, 1], clamp),
        transform: `translateY(${interpolate(p, [0, 1], [16, ativa ? -4 : 0])}px) scale(${
          ativa ? interpolate(p, [0, 1], [0.95, 1.08]) : interpolate(p, [0, 1], [0.95, 1])
        })`,
        color: ativa ? COR_DESTAQUE : "#FFFFFF",
        textShadow: ativa
          ? "0 0 38px rgba(255, 210, 63, 0.6), 0 6px 22px rgba(2, 8, 50, 0.6)"
          : falada
            ? "0 0 24px rgba(255, 255, 255, 0.25), 0 6px 22px rgba(2, 8, 50, 0.6)"
            : "none",
      }}
    >
      {palavra.word}
      {marcador > 0.01 && (
        <span
          style={{
            position: "absolute",
            left: "6%",
            bottom: "-0.06em",
            height: "0.1em",
            width: `${88 * marcador}%`,
            borderRadius: 999,
            background: COR_DESTAQUE,
            boxShadow: "0 0 18px rgba(255, 210, 63, 0.7)",
          }}
        />
      )}
    </span>
  );
};

export const TelaAzul: React.FC<Props> = ({ inicio, fim, segments }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const saidaInicio = inicioSaidaTelaAzul(segments, inicio, fim);

  if (t < inicio || t >= saidaInicio + SAIDA_SEG) {
    return null;
  }

  // Entrada em duas camadas: uma guia clara sobe primeiro e o painel vem logo atrás
  const molaEntrada = (atraso: number) =>
    spring({
      frame: (t - inicio - atraso) * fps,
      fps,
      config: { damping: 18, stiffness: 130, mass: 0.75 },
      durationInFrames: Math.round(ENTRADA_SEG * fps),
    });
  const guia = molaEntrada(0);
  const painel = molaEntrada(0.07);
  const saida = interpolate(t, [saidaInicio, saidaInicio + SAIDA_SEG], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const descida = saida * 1920;

  // Textos começam a entrar quando o painel já cobre quase toda a tela
  const aparece = inicio + ENTRADA_SEG * 0.55;
  const blocos = segmentosNaFaixa(segments, inicio, fim);
  let indice = blocos.findIndex((s, i) => {
    const proximo = blocos[i + 1];
    return t < (proximo ? proximo.start : Infinity);
  });
  if (indice === -1) {
    indice = blocos.length - 1;
  }
  const bloco = blocos[indice];
  const proximo = blocos[indice + 1];

  // Troca entre frases: a atual sobe, desfoca e some pouco antes da próxima
  const trocaSaida = proximo
    ? interpolate(t, [proximo.start - TROCA_SEG, proximo.start], [0, 1], {
        ...clamp,
        easing: Easing.in(Easing.quad),
      })
    : 0;

  // Entrada de cada frase: sobe e cresce. A primeira entra assim que o painel cobre
  // a tela (palavras esmaecidas até serem faladas), evitando tela azul vazia.
  const inicioBloco = indice === 0 ? aparece : Math.max(bloco?.start ?? aparece, aparece);
  const entradaBloco = spring({
    frame: (t - inicioBloco) * fps,
    fps,
    config: { damping: 15, stiffness: 200, mass: 0.6 },
  });

  // Na saída do painel o texto esmaece junto, ao longo de todo o SAIDA_SEG
  const textoSaida = interpolate(t, [saidaInicio, saidaInicio + SAIDA_SEG], [1, 0], {
    ...clamp,
    easing: Easing.inOut(Easing.quad),
  });

  const palavras: PalavraAlinhada[] =
    bloco?.words && bloco.words.length > 0
      ? bloco.words
      : (bloco?.text ?? "")
          .trim()
          .split(/\s+/)
          .map((word) => ({ word, start: bloco?.start, end: bloco?.end }));

  // Leve deriva do brilho do fundo para não ficar chapado
  const brilhoX = interpolate(t, [inicio, saidaInicio], [32, 68], clamp);

  return (
    <AbsoluteFill style={{ transform: `translateY(${descida}px)` }}>
      <AbsoluteFill
        style={{
          transform: `translateY(${(1 - guia) * 1920}px)`,
          backgroundColor: AZUL_GUIA,
        }}
      />
      <AbsoluteFill
        style={{
          transform: `translateY(${(1 - painel) * 1920}px)`,
          background: `radial-gradient(ellipse 95% 70% at ${brilhoX}% 40%, ${AZUL} 0%, ${AZUL} 32%, ${AZUL_ESCURO} 100%)`,
          boxShadow: "0 -30px 60px rgba(0, 0, 0, 0.35)",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {/* textura de linhas finas, como nas referências */}
        <AbsoluteFill
          style={{
            opacity: 0.06,
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(255,255,255,0.9) 0px, rgba(255,255,255,0.9) 1px, transparent 1px, transparent 4px)",
          }}
        />
        {bloco && (
          <div
            key={indice}
            style={{
              maxWidth: 920,
              padding: "0 40px",
              textAlign: "center",
              fontFamily,
              fontWeight: 900,
              fontSize: 120,
              lineHeight: 1.06,
              letterSpacing: -2,
              textTransform: "uppercase",
              opacity: entradaBloco * (1 - trocaSaida) * textoSaida,
              transform: `translateY(${
                interpolate(entradaBloco, [0, 1], [56, 0]) - 70 * trocaSaida
              }px) scale(${interpolate(entradaBloco, [0, 1], [0.92, 1]) * (1 - 0.04 * trocaSaida)})`,
            }}
          >
            {palavras.map((p, i) => (
              <React.Fragment key={i}>
                {i > 0 && " "}
                <PalavraGrande palavra={p} t={t} aparece={aparece} fps={fps} />
              </React.Fragment>
            ))}
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
