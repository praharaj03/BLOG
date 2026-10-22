import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name} blog`;
export const size = { width: 1200, height: 630 };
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
          justifyContent: "center",
          padding: "72px 88px",
          background: "radial-gradient(ellipse at 90% 5%, #173b25 0%, #080b09 55%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, color: "#86efac", fontSize: 24, letterSpacing: 4, textTransform: "uppercase" }}>
          <div style={{ width: 54, height: 54, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #4ade8066", borderRadius: 14, fontSize: 27, letterSpacing: 0 }}>AP</div>
          {site.name}
        </div>
        <div style={{ display: "flex", marginTop: 58, maxWidth: 950, fontSize: 72, lineHeight: 1.08, fontWeight: 600, letterSpacing: -3 }}>
          Ideas, insights, and stories across every topic.
        </div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 27, color: "#94a3b8" }}>A personal blog by {site.name}</div>
      </div>
    ),
    { ...size },
  );
}
