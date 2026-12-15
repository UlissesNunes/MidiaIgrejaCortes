import React from "react";
import { Composition } from "remotion";
import { CorteFinal } from "./CorteFinal";
import { DadosCorte } from "./types";

const dadosExemplo: DadosCorte = {
  versiculoReferencia: "Salmos 23:1",
  versiculoTexto: "O Senhor é o meu pastor; nada me faltará.",
  segments: [
    {
      start: 0.2,
      end: 4.0,
      text: "A palavra de hoje nos chama para confiar.",
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CorteFinal"
        component={CorteFinal}
        durationInFrames={30 * 105}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={dadosExemplo}
      />
    </>
  );
};
