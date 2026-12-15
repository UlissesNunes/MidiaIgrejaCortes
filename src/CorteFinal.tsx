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
import { VersiculoCard } from "./VersiculoCard";
import { DadosCorte } from "./types";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

export const CorteFinal: React.FC<DadosCorte> = ({
  sourceFile,
  audioFile,
  musicaFile,
  musicaVolume = 0.4,
  logoFile,
  versiculoReferencia,
  versiculoTexto,
  segments,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const progresso = frame / Math.max(1, durationInFrames - 1);

  // Ken Burns: zoom lento 1.03 → 1.08 + leve "respiro" e deriva sutil.
  // Zoom contido para não evidenciar a baixa resolução do original.
  const respiro = Math.sin((frame / fps) * ((2 * Math.PI) / 7)) * 0.006;
  const escala = interpolate(progresso, [0, 1], [1.03, 1.08]) + respiro;
  const derivaX = interpolate(progresso, [0, 1], [-10, 10]);
  const derivaY = interpolate(progresso, [0, 1], [6, -6]);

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
              transform: `translate(${derivaX}px, ${derivaY}px) scale(${escala})`,
              // Color grading leve: contraste, saturação e um toque quente
              filter: "contrast(1.14) saturate(1.1) brightness(1.03) sepia(0.06)",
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
              "radial-gradient(ellipse 75% 65% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.42) 100%)",
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(to top, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 32%)",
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

        <LegendaDinamica segments={segments} />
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
