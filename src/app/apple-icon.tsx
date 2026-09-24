import { ImageResponse } from "next/og"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #6366f1, #4338ca)",
        }}
      >
        <div
          style={{
            width: 104,
            height: 76,
            borderRadius: 16,
            border: "12px solid white",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            paddingRight: 10,
          }}
        >
          <div
            style={{ width: 16, height: 16, borderRadius: 8, background: "white" }}
          />
        </div>
      </div>
    ),
    size
  )
}
