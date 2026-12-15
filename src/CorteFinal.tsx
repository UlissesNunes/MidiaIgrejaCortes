import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { LegendaDinamica } from "./LegendaDinamica";
import { DURACAO_SAIDA_TELA_AZUL, TelaAzul, inicioSaidaTelaAzul } from "./TelaAzul";
import { VersiculoCard } from "./VersiculoCard";
import { DadosCorte } from "./types";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

// Granulação fina de filme (ruído SVG estático, deslocado a cada quadro)
const GRAO =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export const CorteFinal: React.FC<DadosCorte> = ({
  sourceFile,
  audioFile,
  musicaFile,
  musicaVolume = 0.4,
  logoFile,
  telaAzul,
  versiculoReferencia,
  versiculoTexto,
  segments,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const progresso = frame / Math.max(1, durationInFrames - 1);

  // Ken Burns sutil: zoom lento 1.02 → 1.05 + leve "respiro" e deriva curta.
  // Zoom contido para não evidenciar a baixa resolução das fontes (upscale).
  const respiro = Math.sin((frame / fps) * ((2 * Math.PI) / 7)) * 0.004;
  const escala = interpolate(progresso, [0, 1], [1.02, 1.05]) + respiro;
  const derivaX = interpolate(progresso, [0, 1], [-8, 8]);
  const derivaY = interpolate(progresso, [0, 1], [5, -5]);

  // Quando o painel azul começa a descer (após a última palavra da faixa)
  const tempo = frame / fps;
  const saidaAzul = telaAzul
    ? inicioSaidaTelaAzul(segments, telaAzul.inicio, telaAzul.fim)
    : 0;

  // Micro "punch-in" ao voltar da tela azul: +2,5% que assenta em ~0,8 s
  const retorno = telaAzul
    ? interpolate(
        tempo,
        [saidaAzul, saidaAzul + DURACAO_SAIDA_TELA_AZUL + 0.45],
        [0.025, 0],
        { ...clamp, easing: (x) => 1 - (1 - x) ** 3 }
      ) * (tempo >= saidaAzul ? 1 : 0)
    : 0;
  const escalaFinal = escala + retorno;

  // Luz quente suave vinda do alto, "respirando" devagar
  const luz = 0.18 + Math.sin(tempo * ((2 * Math.PI) / 9)) * 0.04;

  // Fade de abertura/encerramento a partir do preto
  const fadeGeral = interpolate(
    frame,
    [0, fps * 0.5, durationInFrames - fps * 0.8, durationInFrames - 1],
    [0, 1, 1, 0],
    clamp
  );

  const opacidadeLogo = interpolate(
    frame,
    [fps * 0.8, fps * 1.8, durationInFrames - fps * 0.8, durationInFrames],
    [0, 0.82, 0.82, 0],
    clamp
  );

  const calcularVolumeMusica = (f: number) =>
    interpolate(
      f,
      [0, fps * 1.5, durationInFrames - fps * 3, durationInFrames],
      [0, musicaVolume, musicaVolume, 0],
      clamp
    );

  return (
    <AbsoluteFill style={{ backgroundColor: "#05070C" }}>
      <AbsoluteFill style={{ opacity: fadeGeral }}>
        {sourceFile && (
          <AbsoluteFill
            style={{
              transform: `translate(${derivaX}px, ${derivaY}px) scale(${escalaFinal})`,
              // Grading calibrado com padroesEdicao/: refs mais escuras (YAVG~83) e saturadas
              filter: "contrast(1.16) saturate(1.22) brightness(0.95) sepia(0.06)",
            }}
          >
            <OffthreadVideo
              src={staticFile(`temp/${sourceFile}`)}
              muted={Boolean(audioFile)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>
        )}

        {/* Vinheta discreta + reforço de contraste atrás da legenda */}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(ellipse 75% 65% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.5) 100%)",
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(to top, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 32%)",
          }}
        />

        {/* Luz quente difusa (soft-light) e topo levemente escurecido p/ versículo e logo */}
        <AbsoluteFill
          style={{
            mixBlendMode: "soft-light",
            opacity: luz,
            background:
              "radial-gradient(ellipse 80% 45% at 35% 18%, rgba(255,196,120,1) 0%, rgba(255,196,120,0) 70%)",
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0) 16%)",
          }}
        />
        <AbsoluteFill
          style={{
            backgroundImage: GRAO,
            backgroundSize: "256px 256px",
            backgroundPosition: `${(frame * 73) % 256}px ${(frame * 151) % 256}px`,
            mixBlendMode: "overlay",
            opacity: 0.07,
          }}
        />

        <VersiculoCard referencia={versiculoReferencia} texto={versiculoTexto} />

        {logoFile && (
          <Img
            src={staticFile(`assets/${logoFile}`)}
            style={{
              position: "absolute",
              top: 100,
              right: 60,
              width: 112,
              height: 112,
              opacity: opacidadeLogo,
              filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.45))",
            }}
          />
        )}

        <LegendaDinamica
          segments={segments}
          ocultarEntre={telaAzul ? [telaAzul.inicio, saidaAzul] : undefined}
        />

        {telaAzul && (
          <TelaAzul inicio={telaAzul.inicio} fim={telaAzul.fim} segments={segments} />
        )}
      </AbsoluteFill>

      {audioFile && <Audio src={staticFile(`temp/${audioFile}`)} volume={1} />}

      {musicaFile && (
        <Audio
          src={staticFile(`assets/${musicaFile}`)}
          loop
          volume={calcularVolumeMusica}
        />
      )}
    </AbsoluteFill>
  );
};
