import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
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

const FPS = 30;
const DURACAO_PADRAO_SEGUNDOS = 105;

const calcularMetadata: CalculateMetadataFunction<DadosCorte> = ({ props }) => {
  const duracao =
    props.duracaoSegundos && props.duracaoSegundos > 0
      ? props.duracaoSegundos
      : DURACAO_PADRAO_SEGUNDOS;
  return { durationInFrames: Math.ceil(duracao * FPS) };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CorteFinal"
        component={CorteFinal}
        durationInFrames={FPS * DURACAO_PADRAO_SEGUNDOS}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={dadosExemplo}
        calculateMetadata={calcularMetadata}
      />
    </>
  );
};
