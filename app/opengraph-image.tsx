import { ImageResponse } from "next/og";

export const alt = "Christmas Dev Challenge 2026 — inscriptions le 21, défi du 22 au 23, résultats le 25 décembre";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(180deg, #0b1533 0%, #050a1a 100%)",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 28,
            letterSpacing: 3,
            color: "#bae6fd",
          }}
        >
          CHRISTMAS DEV CHALLENGE 2026
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              fontSize: 76,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: -2,
            }}
          >
            Code ton sapin de Noël.
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              color: "#e0f2fe",
              lineHeight: 1.4,
            }}
          >
            Inscriptions le 21 décembre · Défi du 22 au 23 · Résultats le 25
          </div>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 24,
            color: "#93c5fd",
          }}
        >
          christmasdevchallenge.vercel.app
        </div>
      </div>
    ),
    size,
  );
}
