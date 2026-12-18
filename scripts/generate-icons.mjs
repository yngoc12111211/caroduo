/**
 * Tạo icon PWA PNG (192, 512) + apple-touch-icon (180) — Node thuần, không
 * dependency (giống `generate-og.mjs`, dùng zlib + CRC32 tự viết).
 *
 * Chạy lại khi đổi brand:
 *   node scripts/generate-icons.mjs
 *
 * Thiết kế lấy từ `src/app/icon.svg`: nền xanh `#1f7a3d`, lưới caro màu kem
 * `#f5f3ec`, quân Đen `#1b2a22` + quân Trắng kem. Nền tràn viền (không trong
 * suốt) để đúng chuẩn maskable + apple-touch-icon (iOS tự bo góc, nền trong
 * suốt sẽ thành viền đen). Nội dung nằm trong vùng an toàn 80% ở giữa.
 */

import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const BG = [31, 122, 61]
const CREAM = [245, 243, 236]
const DARK = [27, 42, 34]

const GRID_LINES = [128, 192, 256, 320, 384]
const GRID_FROM = 128
const GRID_TO = 384
const GRID_HALF_WIDTH = 6
const STONES = [
  { x: 192, y: 192, r: 38, color: DARK },
  { x: 320, y: 256, r: 38, color: CREAM },
]

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

function sample(u, v) {
  let color = BG
  const onVertical =
    v >= GRID_FROM - GRID_HALF_WIDTH &&
    v <= GRID_TO + GRID_HALF_WIDTH &&
    GRID_LINES.some((x) => Math.abs(u - x) <= GRID_HALF_WIDTH)
  const onHorizontal =
    u >= GRID_FROM - GRID_HALF_WIDTH &&
    u <= GRID_TO + GRID_HALF_WIDTH &&
    GRID_LINES.some((y) => Math.abs(v - y) <= GRID_HALF_WIDTH)
  if (onVertical || onHorizontal) color = mix(color, CREAM, 0.85)

  for (const stone of STONES) {
    const dx = u - stone.x
    const dy = v - stone.y
    if (dx * dx + dy * dy <= stone.r * stone.r) color = stone.color
  }
  return color
}

function render(size) {
  const SS = 3
  const pixels = Buffer.alloc(size * size * 3)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const u = ((x + (sx + 0.5) / SS) / size) * 512
          const v = ((y + (sy + 0.5) / SS) / size) * 512
          const c = sample(u, v)
          r += c[0]
          g += c[1]
          b += c[2]
        }
      }
      const n = SS * SS
      const offset = (y * size + x) * 3
      pixels[offset] = Math.round(r / n)
      pixels[offset + 1] = Math.round(g / n)
      pixels[offset + 2] = Math.round(b / n)
    }
  }
  return pixels
}

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[n] = c >>> 0
}
function crc32(buf) {
  let c = 0xffffffff
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const tag = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([tag, data])))
  return Buffer.concat([len, tag, data, crc])
}

function encodePng(size, pixels) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // truecolor RGB
  const raw = Buffer.alloc(size * (1 + size * 3))
  for (let y = 0; y < size; y += 1) {
    raw[y * (1 + size * 3)] = 0 // filter: none
    pixels.copy(raw, y * (1 + size * 3) + 1, y * size * 3, (y + 1) * size * 3)
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const iconsDir = fileURLToPath(new URL('../public/icons/', import.meta.url))
mkdirSync(iconsDir, { recursive: true })

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]
for (const [name, size] of targets) {
  const png = encodePng(size, render(size))
  writeFileSync(path.join(iconsDir, name), png)
  console.log(`${name}: ${size}x${size}, ${png.length} bytes`)
}
