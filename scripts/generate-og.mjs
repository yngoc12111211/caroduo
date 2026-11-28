/**
 * Tạo ảnh OG tĩnh 1200×630 bằng Node thuần — KHÔNG dependency, KHÔNG canvas.
 *
 * ── Vì sao không dùng sharp/canvas ─────────────────────────────────────────
 * Story 3-5 cần 1 ảnh brand cho mọi phòng. Thêm native dependency chỉ để vẽ
 * 1 PNG là không đáng (S1: solo dev, $0-10/tháng). PNG được commit sẵn; script
 * này chỉ chạy lại khi đổi brand — không nằm trong build runtime.
 *
 * Chữ dùng bitmap font 5×7 tự define — đủ cho "CARODUO" + dòng phụ.
 */

import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const W = 1200
const H = 630

// ---------------------------------------------------------------------------
// Bitmap font 5×7 — mỗi ký tự 7 dòng, mỗi dòng 5 bit (MSB = trái).
// ---------------------------------------------------------------------------
const FONT = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01111, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b01111],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01111, 0b10000, 0b10000, 0b10111, 0b10001, 0b10001, 0b01111],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b11111],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0b00110, 0b00110],
  '1': [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  '5': [0b11111, 0b10000, 0b10000, 0b11110, 0b00001, 0b00001, 0b11110],
  '-': [0, 0, 0, 0b11111, 0, 0, 0],
}

const BG = [245, 243, 236]
const GREEN = [31, 122, 61]
const DARK = [27, 42, 34]
const GRAY = [92, 107, 97]

const pixels = Buffer.alloc(W * H * 3)
for (let i = 0; i < W * H; i += 1) {
  pixels[i * 3] = BG[0]
  pixels[i * 3 + 1] = BG[1]
  pixels[i * 3 + 2] = BG[2]
}

function rect(x, y, w, h, color) {
  for (let row = Math.max(0, y); row < Math.min(H, y + h); row += 1) {
    for (let col = Math.max(0, x); col < Math.min(W, x + w); col += 1) {
      const i = (row * W + col) * 3
      pixels[i] = color[0]
      pixels[i + 1] = color[1]
      pixels[i + 2] = color[2]
    }
  }
}

function text(str, x, y, scale, color) {
  let cursor = x
  for (const ch of str.toUpperCase()) {
    const glyph = FONT[ch] ?? FONT[' ']
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        if ((glyph[row] & (1 << (4 - col))) !== 0) {
          rect(cursor + col * scale, y + row * scale, scale, scale, color)
        }
      }
    }
    cursor += 6 * scale
  }
}

// Brand block
rect(90, 200, 12, 150, GREEN)
text('CARODUO', 128, 218, 10, DARK)
text('CARO ONLINE - CHO MACH', 130, 335, 3, GRAY)
text('MO LINK LA CHOI', 130, 390, 3, GREEN)

// Mini board on the right — 5×5 stones, hand-drawn grid.
const boardX = 830
const boardY = 170
const cell = 58
rect(boardX - 16, boardY - 16, cell * 5 + 32, cell * 5 + 32, [255, 255, 255])
for (let i = 0; i <= 5; i += 1) {
  rect(boardX + i * cell - 1, boardY, 2, cell * 5, [200, 206, 199])
  rect(boardX, boardY + i * cell - 1, cell * 5, 2, [200, 206, 199])
}
function stone(col, row, color) {
  const cx = boardX + col * cell
  const cy = boardY + row * cell
  const r = 22
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      if (dx * dx + dy * dy <= r * r) {
        rect(cx + dx, cy + dy, 1, 1, color)
      }
    }
  }
}
stone(1, 1, DARK)
stone(2, 1, [255, 255, 255])
stone(2, 2, DARK)
stone(3, 2, [255, 255, 255])
stone(3, 3, DARK)
rect(cxRing(), cyRing(), 8, 8, [208, 64, 42])

function cxRing() {
  return boardX + 3 * cell - 4
}
function cyRing() {
  return boardY + 3 * cell - 4
}

// ---------------------------------------------------------------------------
// PNG encode — signature + IHDR + IDAT + IEND, CRC32 thuần.
// ---------------------------------------------------------------------------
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

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(W, 0)
ihdr.writeUInt32BE(H, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 2 // truecolor RGB
const raw = Buffer.alloc(H * (1 + W * 3))
for (let y = 0; y < H; y += 1) {
  raw[y * (1 + W * 3)] = 0 // filter: none
  pixels.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3)
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
])

writeFileSync(new URL('../public/og-cover.png', import.meta.url), png)
console.log(`og-cover.png: ${W}x${H}, ${png.length} bytes`)
