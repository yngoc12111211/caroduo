/**
 * Nội dung trang luật chơi — story 7-3 (F-17).
 *
 * ── Vì sao dữ liệu nằm ở `shared/`, không viết thẳng trong JSX ────────────
 * Trang luật là **hợp đồng công khai** với người chơi: nếu nó nói một đằng mà
 * engine chạy một nẻo thì sản phẩm mất uy tín đúng ở điểm khác biệt #1. Tách
 * thành dữ liệu thuần cho phép test PARITY với `core/rules/rulesets.ts`
 * (`tests/unit/rule-sheet.test.ts`) — lệch là đỏ ngay, không chờ ai đọc lại
 * trang.
 *
 * `shared/` KHÔNG được import `core/` (I1: client bundle, I2: core thuần), nên
 * ở đây khai báo lại luật dạng literal rồi ràng buộc bằng test — cùng pattern
 * với `shared/room-options.ts`.
 */

/** Kết quả một tình huống luật. `info` = không phải điều kiện thắng/thua. */
export type RuleOutcome = 'win' | 'no-win' | 'draw' | 'info'

export interface RuleRow {
  /** R1..R8 — khớp đúng bảng PRD §8.0. */
  readonly id: string
  readonly situation: string
  readonly outcome: RuleOutcome
  /** Nhãn ngắn hiện trên badge. */
  readonly verdict: string
  readonly note: string
  /**
   * Minh hoạ 1 hàng: `X` = quân ta, `O` = quân đối thủ (chặn), `_` = ô trống.
   * `undefined` với luật không vẽ được bằng một hàng (R5/R7/R8).
   */
  readonly pattern?: string
}

/**
 * Bảng R1–R8. Thứ tự và nội dung phải khớp PRD §8.0 — test parity kiểm id.
 */
export const RULE_ROWS: ReadonlyArray<RuleRow> = [
  {
    id: 'R1',
    situation: '5 quân liên tiếp, cả hai đầu đều trống',
    outcome: 'win',
    verdict: 'THẮNG',
    note: 'Luật cơ bản. Không ai chặn được nữa nên thắng chắc.',
    pattern: '_XXXXX_',
  },
  {
    id: 'R2',
    situation: '5 quân liên tiếp, một đầu bị chặn',
    outcome: 'win',
    verdict: 'THẮNG',
    note: 'Điểm người chơi hay hiểu sai nhất: bị chặn một đầu VẪN thắng.',
    pattern: 'OXXXXX_',
  },
  {
    id: 'R3',
    situation: '5 quân liên tiếp, cả hai đầu bị chặn',
    outcome: 'no-win',
    verdict: 'KHÔNG THẮNG',
    note: 'Đây là "luật chặn hai đầu" — khác biệt cốt lõi của CaroDuo.',
    pattern: 'OXXXXXO',
  },
  {
    id: 'R4',
    situation: '6 quân trở lên (overline)',
    outcome: 'win',
    verdict: 'TÙY ĐOẠN 5',
    note: 'Chuỗi dài hơn 5 không tự thắng, nhưng xét mọi đoạn con dài đúng 5. "_XXXXXX_" thắng vì có đoạn 5 chỉ chặn một đầu; "OXXXXXXO" không thắng vì mọi đoạn 5 đều chặn hai đầu.',
    pattern: '_XXXXXX_',
  },
  {
    id: 'R5',
    situation: 'Bàn cờ đầy, không ai thắng',
    outcome: 'draw',
    verdict: 'HÒA',
    note: 'Không còn ô trống và không ai tạo được 5 quân hợp lệ.',
  },
  {
    id: 'R6',
    situation: 'Một nước tạo 2 chuỗi 5 cùng lúc',
    outcome: 'win',
    verdict: 'THẮNG',
    note: 'Đòn đôi (double threat) — đối thủ chỉ chặn được một, nên tính thắng ngay.',
  },
  {
    id: 'R7',
    situation: 'Ai đi trước?',
    outcome: 'info',
    verdict: 'QUÂN ĐEN',
    note: 'Đen (màu tối) đi trước. Đấu lại thì đổi bên để công bằng.',
  },
  {
    id: 'R8',
    situation: 'Bàn 19×19',
    outcome: 'info',
    verdict: 'CÙNG LUẬT',
    note: 'Không có biến thể luật theo kích thước bàn — R1–R6 áp dụng y hệt.',
  },
] as const

export interface ComparisonRow {
  readonly situation: string
  readonly vn: string
  readonly standard: string
  readonly freestyle: string
  readonly renju: string
}

/**
 * Bảng so sánh VN với các luật quốc tế — F-17 AC3. Đây là chỗ người chơi quốc
 * tế hiểu vì sao "Gomoku" họ biết lại khác CaroDuo.
 */
export const COMPARISON_ROWS: ReadonlyArray<ComparisonRow> = [
  {
    situation: '5 quân, hai đầu trống',
    vn: 'Thắng',
    standard: 'Thắng',
    freestyle: 'Thắng',
    renju: 'Thắng',
  },
  {
    situation: '5 quân, một đầu chặn',
    vn: 'Thắng',
    standard: 'Thắng',
    freestyle: 'Thắng',
    renju: 'Thắng',
  },
  {
    situation: '5 quân, hai đầu chặn',
    vn: 'Không thắng',
    standard: 'Thắng',
    freestyle: 'Thắng',
    renju: 'Thắng',
  },
  {
    situation: '6+ quân (overline)',
    vn: 'Tùy đoạn 5',
    standard: 'Không thắng',
    freestyle: 'Thắng',
    renju: 'Đen: thua ngay',
  },
  {
    situation: 'Nước cấm 3-3 / 4-4',
    vn: 'Không cấm',
    standard: 'Không cấm',
    freestyle: 'Không cấm',
    renju: 'Cấm với Đen',
  },
] as const

export interface RulesetSummary {
  readonly id: string
  readonly name: string
  readonly tagline: string
  readonly available: boolean
}

/** 4 luật chọn được khi tạo phòng — khớp `shared/room-options.ts`. */
export const RULESET_SUMMARIES: ReadonlyArray<RulesetSummary> = [
  {
    id: 'vn',
    name: 'Caro Việt Nam',
    tagline: 'Chặn hai đầu mới không thắng. Luật mặc định của CaroDuo.',
    available: true,
  },
  {
    id: 'freestyle',
    name: 'Free-style',
    tagline: '5 quân trở lên là thắng, kể cả 6, 7 quân.',
    available: true,
  },
  {
    id: 'standard',
    name: 'Standard (Gomoku)',
    tagline: 'Đúng 5 quân mới thắng. Luật quốc tế phổ biến.',
    available: true,
  },
  {
    id: 'renju',
    name: 'Renju',
    tagline: 'Đen bị cấm 3-3, 4-4 và thua nếu đi 6 quân. Sắp có ở v1.1.',
    available: false,
  },
] as const

/** Một ô minh hoạ trên hàng mẫu. */
export type MiniCell = 'black' | 'white' | 'empty'

/**
 * Dịch pattern (`X`/`O`/`_`) thành mảng ô để render. Tách khỏi JSX để test
 * được bằng hàm thuần — và để trang luật không có logic nằm trong markup.
 */
export function parsePattern(pattern: string): MiniCell[] {
  return [...pattern].map((char) => {
    if (char === 'X') return 'black'
    if (char === 'O') return 'white'
    return 'empty'
  })
}

/** Nhãn tiếng Việt cho một kết quả luật. */
export function outcomeLabel(outcome: RuleOutcome): string {
  switch (outcome) {
    case 'win':
      return 'Thắng'
    case 'no-win':
      return 'Không thắng'
    case 'draw':
      return 'Hòa'
    case 'info':
      return 'Thông tin'
  }
}
