import { ImageResponse } from "next/og";

const ALLOWED = new Set([180, 192, 512]);

export function GET(req: Request) {
  const asked = Number(new URL(req.url).searchParams.get("size"));
  const size = ALLOWED.has(asked) ? asked : 512;
  const side = Math.round(size * 0.36);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0E5A63",
        }}
      >
        <div
          style={{
            width: side,
            height: side,
            background: "#F0B429",
            borderTopLeftRadius: "50%",
            borderTopRightRadius: 0,
            borderBottomRightRadius: "50%",
            borderBottomLeftRadius: "50%",
            transform: "rotate(-45deg)",
            marginTop: Math.round(size * 0.04),
          }}
        />
      </div>
    ),
    { width: size, height: size }
  );
}