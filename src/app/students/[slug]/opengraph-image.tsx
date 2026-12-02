import { ImageResponse } from "next/og";
import { getPublicProfile } from "@/lib/public-data";
import { initials } from "@/lib/profile";

export const alt = "Buildemics student profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) return new Response("Not found", { status: 404 });
  const name = p?.name ?? "Buildemics Student";
  const headline = p?.headline ?? "Student research and projects";
  const meta = p ? [p.grade ? `Grade ${p.grade}` : null, p.school].filter(Boolean).join(" · ") : "";
  const skills = p?.skills.slice(0, 4) ?? [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #FFFFFF 0%, #F4F2FF 55%, #E4D3FA 100%)",
          color: "#252829",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>
            buildemics<span style={{ color: "#5d6366", fontWeight: 500, marginLeft: 10 }}>students</span>
          </div>
          {p?.featured && (
            <div
              style={{
                display: "flex",
                background: "linear-gradient(90deg, #5C1FD0, #2F1AA3)",
                color: "white",
                padding: "10px 22px",
                borderRadius: 999,
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              BUILDEMICS RESEARCHER
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div
            style={{
              width: 170,
              height: 170,
              borderRadius: 40,
              background: "linear-gradient(135deg, #BA8CEE, #2F1AA3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 70,
              fontWeight: 700,
            }}
          >
            {initials(name)}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ fontSize: 68, fontWeight: 800, letterSpacing: -2 }}>{name}</div>
            {meta && <div style={{ fontSize: 28, color: "#5d6366", marginTop: 6 }}>{meta}</div>}
            <div style={{ fontSize: 34, marginTop: 18, lineHeight: 1.25, color: "#252829" }}>
              {headline.length > 110 ? `${headline.slice(0, 107)}…` : headline}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          {skills.map((s) => (
            <div key={s} style={{ display: "flex", background: "white", border: "2px solid #BA8CEE", color: "#2F1AA3", padding: "8px 20px", borderRadius: 999, fontSize: 24, fontWeight: 600 }}>
              {s}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
