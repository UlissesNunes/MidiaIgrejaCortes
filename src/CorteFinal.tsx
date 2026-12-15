import React from "react";
import {
  AbsoluteFill,
  Audio,
  Video,
  interpolate,
  staticFile,
  useVideoConfig,
} from "remotion";
import { LegendaDinamica } from "./LegendaDinamica";
import { VersiculoCard } from "./VersiculoCard";
import { DadosCorte } from "./types";

export const CorteFinal: React.FC<DadosCorte> = ({
  sourceFile,
  audioFile,
  musicaFile,
  musicaVolume = 0.08,
  versiculoReferencia,
  versiculoTexto,
  segments,
}) => {
  const { fps, durationInFrames } = useVideoConfig();

  const calcularVolumeMusica = (frame: number) => {
    const fadeInFrames = fps * 1;
    const fadeOutInicio = Math.max(fadeInFrames, durationInFrames - fps * 2.5);

    if (frame < fadeInFrames) {
      return interpolate(frame, [0, fadeInFrames], [0, musicaVolume], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }

    if (frame > fadeOutInicio) {
      return interpolate(
        frame,
        [fadeOutInicio, durationInFrames],
        [musicaVolume, 0],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }
      );
    }

    return musicaVolume;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#090D16" }}>
      {sourceFile && (
        <Video
          src={staticFile(`temp/${sourceFile}`)}
          muted={Boolean(audioFile)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      )}

      {audioFile && <Audio src={staticFile(`temp/${audioFile}`)} volume={1} />}

      {musicaFile && (
        <Audio
          src={staticFile(`assets/${musicaFile}`)}
          loop
          volume={calcularVolumeMusica}
        />
      )}

      <VersiculoCard
        referencia={versiculoReferencia}
        texto={versiculoTexto}
      />

      <LegendaDinamica segments={segments} />
    </AbsoluteFill>
  );
};
