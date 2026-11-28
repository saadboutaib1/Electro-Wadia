#!/usr/bin/env node
/**
 * Generates the PWA / favicon PNG icons and the default Open Graph image from
 * the ELECTRO WADIA emblem geometry (same paths as src/components/brand/logo.tsx).
 * Dependency-free: a tiny rasterizer (supersampled polygons) + PNG encoder (zlib).
 *
 * Usage: node scripts/generate-icons.mjs
 * Replace these with the official logo files when brand assets are available.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pub = resolve(root, 'public')
mkdirSync(resolve(pub, 'icons'), { recursive: true })

// Emblem geometry in a 48×48 box.
const W_SHAPE = [
  [9, 13],
  [15.2, 13],
  [18.6, 26.4],
  [23, 13],
  [27.4, 13],
  [31.7, 26.4],
  [35.1, 13],
  [39, 13],
  [33.2, 35],
  [29.1, 35],
  [25, 22.6],
  [20.9, 35],
  [16.8, 35],
]
const BOLT = [
  [27.5, 6],
  [22, 19],
  [27, 19],
  [24, 28],
  [32.5, 15],
  [27.3, 15],
  [30, 6],
]

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

function inPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function inRoundRect(x, y, s, r) {
  const cx = Math.min(Math.max(x, r), s - r)
  const cy = Math.min(Math.max(y, r), s - r)
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

/**
 * Renders the emblem into an RGBA buffer.
 * @param {number} w @param {number} h canvas size
 * @param {{ x: number, y: number, size: number, rounded: boolean, bg?: [number[], number[]] }} o
 */
function render(w, h, o) {
  const px = new Uint8ClampedArray(w * h * 4)
  const bgA = hex('#0B2A5B')
  const bgB = hex('#071323')
  const boltA = hex('#00BFFF')
  const boltB = hex('#2563EB')
  const SS = 3
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const fx = x + (sx + 0.5) / SS
          const fy = y + (sy + 0.5) / SS
          let col = null
          if (o.bg) col = mix(o.bg[0], o.bg[1], (fx / w + fy / h) / 2)
          const ex = ((fx - o.x) / o.size) * 48
          const ey = ((fy - o.y) / o.size) * 48
          const inside =
            ex >= 0 && ey >= 0 && ex <= 48 && ey <= 48 && (!o.rounded || inRoundRect(ex, ey, 48, 13))
          if (inside) {
            col = mix(bgA, bgB, (ex + ey) / 96)
            if (inPoly(ex, ey, W_SHAPE)) col = mix(boltA, boltB, (ex - 10 + ey - 8) / 60)
            if (inPoly(ex, ey, BOLT)) col = [255, 255, 255]
          }
          if (col) {
            r += col[0]
            g += col[1]
            b += col[2]
            a += 255
          }
        }
      }
      const n = SS * SS
      const i = (y * w + x) * 4
      const alpha = a / n
      px[i] = alpha ? (r / n) * (255 / alpha) : 0
      px[i + 1] = alpha ? (g / n) * (255 / alpha) : 0
      px[i + 2] = alpha ? (b / n) * (255 / alpha) : 0
      px[i + 3] = alpha
    }
  }
  return px
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0
    Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const navyBg = [hex('#071323'), hex('#0B2A5B')]
const out = (name, w, h, o) => {
  writeFileSync(resolve(pub, name), png(w, h, render(w, h, o)))
  console.log(`✔ public/${name}`)
}

out('icons/icon-192.png', 192, 192, { x: 0, y: 0, size: 192, rounded: true })
out('icons/icon-512.png', 512, 512, { x: 0, y: 0, size: 512, rounded: true })
// Maskable: full-bleed background, emblem inside the 80% safe zone.
out('icons/icon-maskable-512.png', 512, 512, { x: 76, y: 76, size: 360, rounded: false, bg: navyBg })
out('icons/apple-touch-icon.png', 180, 180, { x: 0, y: 0, size: 180, rounded: false, bg: navyBg })
out('icons/favicon-32.png', 32, 32, { x: 0, y: 0, size: 32, rounded: true })
out('og-image.png', 1200, 630, { x: 435, y: 150, size: 330, rounded: true, bg: navyBg })
