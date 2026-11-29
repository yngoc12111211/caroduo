/**
 * Đo win rate AI vs người trung bình (story 6-5). Chạy trên `dist/`:
 *   pnpm build:ws && node scripts/benchmark-ai.mjs
 *
 * In bảng theo từng blunderRate để tune profile. Đây là MÔ PHỎNG, không phải
 * người thật — xem artifact 6-5.
 */

import { playScrimmage } from '../dist/core/ai/benchmark.js'
import { aiPolicy, AI_CALIBRATION } from '../dist/core/ai/calibration.js'
import { averagePolicy } from '../dist/core/ai/average-player.js'

const GAMES_PER_RATE = 80

// F-12 AC2 cần AI "vừa" thắng 40–60% trước NGƯỜI TRUNG BÌNH. Chỉ đo với một
// policy mô phỏng duy nhất dễ bị overfit. `--profiles` quét 3 mức người để xem
// AI có nằm trong dải 40–60% trên toàn phổ hay chỉ khớp 1 mức.
const HUMAN_PROFILES = [
  { name: 'yếu', winAwareness: 0.75, blockAwareness: 0.55 },
  { name: 'trung bình', winAwareness: 0.95, blockAwareness: 0.85 },
  { name: 'khá', winAwareness: 1, blockAwareness: 1 },
]

function measure(blunderRate, seed0, humanOptions = {}) {
  let aiWins = 0
  let humanWins = 0
  let draws = 0
  let unfinished = 0
  for (let i = 0; i < GAMES_PER_RATE; i += 1) {
    const seed = seed0 + i * 7919
    const ai = aiPolicy(seed, { profile: { ...AI_CALIBRATION, blunderRate } })
    const human = averagePolicy(seed + 101, humanOptions)
    // Đổi màu 50/50 để trung hoà lợi thế Đen đi trước.
    const aiIsBlack = i % 2 === 0
    const result = aiIsBlack
      ? playScrimmage(ai, human, { maxPlies: 200 })
      : playScrimmage(human, ai, { maxPlies: 200 })
    const win = aiIsBlack ? 'black' : 'white'
    const lose = aiIsBlack ? 'white' : 'black'
    if (result.winner === win) aiWins += 1
    else if (result.winner === lose) humanWins += 1
    else if (result.winner === 'draw') draws += 1
    else unfinished += 1
  }
  return { aiWins, humanWins, draws, unfinished, rate: aiWins / GAMES_PER_RATE }
}

if (process.argv.includes('--profiles')) {
  console.log(
    `Ma trận F-12 AC2 — ${GAMES_PER_RATE} ván/ô, seed cố định (MÔ PHỎNG, KHÔNG phải người thật)\n`,
  )
  console.log('blunderRate | ' + HUMAN_PROFILES.map((p) => p.name.padStart(10)).join(' | '))
  for (const rate of [0.25, 0.3, AI_CALIBRATION.blunderRate, 0.35, 0.4]) {
    const cells = HUMAN_PROFILES.map(
      (p) => `${(measure(rate, 12345, p).rate * 100).toFixed(1)}%`.padStart(10),
    )
    console.log(`${String(rate).padEnd(11)} | ${cells.join(' | ')}`)
  }
} else {
  console.log(`AI calibration benchmark — ${GAMES_PER_RATE} ván/mức, seed cố định\n`)
  console.log('blunderRate | AI thắng | Người thắng | Hòa | Chưa xong | Win rate')
  for (const rate of [0, 0.1, 0.2, 0.25, 0.3, AI_CALIBRATION.blunderRate, 0.35, 0.4, 0.5]) {
    const m = measure(rate, 12345)
    console.log(
      `${String(rate).padEnd(11)} | ${String(m.aiWins).padStart(8)} | ${String(m.humanWins).padStart(11)} | ${String(m.draws).padStart(3)} | ${String(m.unfinished).padStart(9)} | ${(m.rate * 100).toFixed(1)}%`,
    )
  }
}
