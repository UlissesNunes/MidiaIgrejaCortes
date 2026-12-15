import React from "react";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

const { fontFamily } = loadFont("normal", {
  weights: ["500", "700"],
  subsets: ["latin", "latin-ext"],
});

type Props = {
  referencia?: string;
  texto?: string;
};

const OPACIDADE_DURANTE_PREGACAO = 0.55;

export const VersiculoCard: React.FC<Props> = ({ referencia, texto }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  if (!texto && !referencia) {
    return null;
  }

  // Entra suave em 0,6–1,4 s e sai nos últimos ~0,8 s
  const opacidade = interpolate(
    frame,
    [fps * 0.6, fps * 1.4, durationInFrames - fps * 0.8, durationInFrames],
    [0, OPACIDADE_DURANTE_PREGACAO, OPACIDADE_DURANTE_PREGACAO, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const deslocamento = interpolate(frame, [fps * 0.6, fps * 1.4], [-14, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Faixa larga e baixa: referência e texto na mesma linha corrida,
  // ocupando a largura até a logo (canto direito) para liberar o vídeo.
  return (
    <div
      style={{
        position: "absolute",
        top: 118,
        left: 50,
        right: 196,
        opacity: opacidade,
        transform: `translateY(${deslocamento}px)`,
        backgroundColor: "rgba(10, 14, 23, 0.5)",
        borderLeft: "4px solid #F59E0B",
        color: "#F8FAFC",
        padding: "9px 16px",
        borderRadius: 10,
        fontFamily,
        fontSize: 20,
        fontWeight: 500,
        lineHeight: 1.3,
      }}
    >
      {referencia && (
        <span
          style={{
            fontWeight: 700,
            color: "#FBBF24",
            letterSpacing: 0.4,
            textTransform: "uppercase",
            marginRight: texto ? 10 : 0,
          }}
        >
          {referencia}
        </span>
      )}
      {texto}
    </div>
  );
};
