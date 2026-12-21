import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

// Logo Dompetku di atas latar putih penuh (tanpa sudut membulat) supaya aman juga
// dipakai sebagai ikon "maskable": isinya berada di dalam zona aman 80% di tengah.
export async function renderAppIcon(size: number) {
  const svg = await readFile(join(process.cwd(), "src/app/icon.svg"), "base64")
  const logo = Math.round(size * 0.8)

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "white",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;base64,${svg}`} alt="" width={logo} height={logo} />
      </div>
    ),
    { width: size, height: size }
  )
}
