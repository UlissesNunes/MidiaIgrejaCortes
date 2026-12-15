import React from "react";
import { AbsoluteFill, Audio, Video, staticFile } from "remotion";
import { LegendaDinamica } from "./LegendaDinamica";
import { VersiculoCard } from "./VersiculoCard";
import { DadosCorte } from "./types";

export const CorteFinal: React.FC<DadosCorte> = ({
  sourceFile,
  audioFile,
  versiculoReferencia,
  versiculoTexto,
  segments,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#090D16" }}>
      {sourceFile && (
        <Video
          src={staticFile(`temp/${sourceFile}`)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      )}

      {audioFile && <Audio src={staticFile(`temp/${audioFile}`)} />}

      <VersiculoCard
        referencia={versiculoReferencia}
        texto={versiculoTexto}
      />

      <LegendaDinamica segments={segments} />
    </AbsoluteFill>
  );
};
