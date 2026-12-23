import { ImageResponse } from "next/og";

// Shared link preview for pages without their own image. Uses the default font, so it makes no
// font fetch or external request at build time.
export const alt = "Masters Hub: home and online tutors in Bangladesh";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// --color-primary-core in globals.css, written as hex because ImageResponse takes plain colours.
const BRAND_BLUE = "#0066ff";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: BRAND_BLUE,
        color: "#ffffff",
        textAlign: "center",
        padding: 64,
      }}
    >
      <div style={{ fontSize: 120, fontWeight: 700, lineHeight: 1.1 }}>
        Masters Hub
      </div>
      <div style={{ fontSize: 48, marginTop: 24 }}>
        Home and online tutors in Bangladesh
      </div>
    </div>,
    { ...size },
  );
}
