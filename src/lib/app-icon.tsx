import { ImageResponse } from "next/og"

// Ikon dompet penuh (tanpa sudut membulat) supaya aman juga dipakai sebagai
// ikon "maskable": isinya berada di dalam zona aman 80% di tengah.
export function renderAppIcon(size: number) {
  const s = size / 180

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
            width: 104 * s,
            height: 76 * s,
            borderRadius: 16 * s,
            border: `${12 * s}px solid white`,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            paddingRight: 10 * s,
          }}
        >
          <div
            style={{
              width: 16 * s,
              height: 16 * s,
              borderRadius: 8 * s,
              background: "white",
            }}
          />
        </div>
      </div>
    ),
    { width: size, height: size }
  )
}
