import { ImageResponse } from "next/og";

export const alt = "InterviewPilot: practice interviews out loud";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          background: "#000000",
          color: "#fafafa",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, color: "#ff7d0c", marginBottom: 32 }}>InterviewPilot</div>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1.1, maxWidth: 900 }}>
          Say your answers out loud before the real interview
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#a3a3a3", marginTop: 32 }}>
          An AI interviewer that listens and scores you.
        </div>
      </div>
    ),
    size,
  );
}
