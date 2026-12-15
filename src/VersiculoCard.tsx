import React from "react";

type Props = {
  referencia?: string;
  texto?: string;
};

export const VersiculoCard: React.FC<Props> = ({ referencia, texto }) => {
  if (!texto && !referencia) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        top: 140,
        left: 64,
        right: 64,
        backgroundColor: "rgba(15, 23, 42, 0.85)",
        borderLeft: "6px solid #F59E0B",
        color: "#F8FAFC",
        padding: "20px 24px",
        borderRadius: 14,
      }}
    >
      {referencia && (
        <div
          style={{
            fontSize: 24,
            fontWeight: 700,
            color: "#FBBF24",
            marginBottom: texto ? 8 : 0,
          }}
        >
          {referencia}
        </div>
      )}
      {texto && (
        <div
          style={{
            fontSize: 28,
            fontWeight: 500,
            lineHeight: 1.35,
          }}
        >
          {texto}
        </div>
      )}
    </div>
  );
};
