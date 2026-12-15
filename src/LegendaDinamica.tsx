import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { SegmentoLegenda } from "./types";

type Props = {
  segments: SegmentoLegenda[];
};

export const LegendaDinamica: React.FC<Props> = ({ segments }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tempoAtual = frame / fps;

  const segmentoAtivo = segments.find(
    (seg) => tempoAtual >= seg.start && tempoAtual <= seg.end
  );

  if (!segmentoAtivo) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        bottom: 260,
        left: 64,
        right: 64,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(10, 14, 23, 0.78)",
          color: "#FFFFFF",
          padding: "18px 28px",
          borderRadius: 18,
          fontSize: 44,
          fontWeight: 700,
          lineHeight: 1.25,
          textAlign: "center",
          maxWidth: 940,
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
        }}
      >
        {segmentoAtivo.text.trim()}
      </div>
    </div>
  );
};
