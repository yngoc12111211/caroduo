/**
 * Nội dung trang "Cách chơi" — dữ liệu thuần, không JSX.
 *
 * ── Vì sao tách khỏi trang ────────────────────────────────────────────────
 * Trang hướng dẫn là chỗ dễ nói sai nhất: "chạm 2 lần trong 1,5 giây", "chờ
 * tối đa 15 giây", "đối thủ rớt thì 60 giây sau mới được nhận thắng". Nếu
 * engine đổi số mà trang vẫn nói số cũ, người chơi làm đúng hướng dẫn và thấy
 * game "lỗi". Vì vậy các con số nằm ở `GUIDE_NUMBERS` và
 * `tests/unit/how-to-play.test.ts` đối chiếu chúng với hằng số thật trong
 * `client/board/placement.ts`, `server/ws/match-queue.ts`,
 * `server/repo/disconnects.ts`, `client/room/reconnect.ts` — lệch là đỏ ngay.
 *
 * `shared/` KHÔNG import `client/`, `server/` hay `core/` (I1/I2) nên ở đây
 * khai báo literal rồi ràng buộc bằng test, cùng pattern với `rule-sheet.ts`.
 */

export interface GuideStep {
  /** Tiêu đề ngắn — hiện đậm trong danh sách. */
  readonly title: string
  /** Một tới hai câu, nói đúng thứ người chơi phải làm. */
  readonly body: string
}

export interface GuideSection {
  /** Anchor + `id` cho JSON-LD. */
  readonly id: string
  readonly title: string
  /** Một câu mở đầu — nêu vấn đề trước khi liệt kê bước. */
  readonly summary: string
  readonly steps: ReadonlyArray<GuideStep>
  /** Liên kết sang trang khác khi mục này chỉ là tóm tắt. */
  readonly link?: { readonly href: string; readonly label: string }
}

/**
 * Số liệu người chơi nhìn thấy. Test parity khoá chúng với code thật.
 *
 * Đơn vị: `doubleTapMs` = ms, `matchTimeoutSec`/`disconnectGraceSec` = giây,
 * `abandonMin` = phút, `reconnectAttempts` = số lần.
 */
export const GUIDE_NUMBERS = {
  doubleTapMs: 1_500,
  matchTimeoutSec: 15,
  disconnectGraceSec: 60,
  abandonMin: 10,
  reconnectAttempts: 8,
} as const

/**
 * Định dạng giây theo tiếng Việt: dấu phẩy thập phân (`1,5 giây`, không phải
 * `1.5 giây`). Tách thành hàm để trang và test dùng CÙNG một chuỗi — không có
 * chỗ nào tự nối số với đơn vị rồi lệch nhau.
 */
export function secondsLabel(ms: number): string {
  const seconds = ms / 1000
  const text = Number.isInteger(seconds)
    ? String(seconds)
    : seconds.toFixed(1).replace('.', ',')
  return `${text} giây`
}

const DOUBLE_TAP_LABEL = secondsLabel(GUIDE_NUMBERS.doubleTapMs)

/**
 * Nhãn hiển thị của MỌI con số trong hướng dẫn. Trang và test cùng đọc từ đây
 * nên không thể lệch nhau kiểu "trang ghi 1.5 giây, test tìm 1,5 giây".
 */
export const GUIDE_LABELS = {
  doubleTap: DOUBLE_TAP_LABEL,
  matchTimeout: secondsLabel(GUIDE_NUMBERS.matchTimeoutSec * 1000),
  disconnectGrace: secondsLabel(GUIDE_NUMBERS.disconnectGraceSec * 1000),
  abandon: `${GUIDE_NUMBERS.abandonMin} phút`,
  reconnect: `${GUIDE_NUMBERS.reconnectAttempts} lần`,
} as const

export const GUIDE_SECTIONS: ReadonlyArray<GuideSection> = [
  {
    id: 'start',
    title: 'Bắt đầu trong 10 giây',
    summary:
      'Ba cách vào bàn. Cả ba đều không cần cài app, không cần đăng ký, không cần nhập email.',
    steps: [
      {
        title: 'Đánh với AI',
        body: 'Bấm “Đánh với AI” ở trang chủ. Có bàn ngay, không phải chờ ai, phù hợp để làm quen luật và thử nước đi.',
      },
      {
        title: 'Ghép người thật',
        body: `Bấm “Ghép người thật”. Hệ thống tìm người cùng luật, cùng cỡ bàn và gần trình độ bạn. Chờ tối đa ${GUIDE_LABELS.matchTimeout}.`,
      },
      {
        title: 'Mời bạn bè bằng link',
        body: 'Bấm “Tạo phòng”, chọn luật rồi gửi link hoặc mã 6 số. Người nhận mở link là vào thẳng bàn — họ chỉ cần chạm vào ô để đi.',
      },
    ],
    link: { href: '/new-room', label: 'Tạo phòng riêng' },
  },
  {
    id: 'moves',
    title: 'Đi một nước',
    summary:
      'Trên điện thoại, một nước là hai lần chạm cùng một ô — lần đầu để xem trước, lần hai để đặt. Trên máy tính chỉ cần một cú click.',
    steps: [
      {
        title: 'Chạm lần 1 — xem trước',
        body: 'Quân mờ hiện ở ô bạn chạm. Đây chưa phải nước đi, đối thủ chưa thấy gì. Chạm ô khác để đổi ý.',
      },
      {
        title: `Chạm lần 2 trong ${DOUBLE_TAP_LABEL} — đặt quân`,
        body: `Chạm lại đúng ô đó. Quá ${DOUBLE_TAP_LABEL} thì quân mờ mất và bạn phải chạm lại từ đầu, để tránh đi nhầm khi vuốt bàn.`,
      },
      {
        title: 'Máy tính và bút cảm ứng: một lần là đi',
        body: 'Không có bước xem trước. Click (hoặc chạm bút) vào ô trống là quân được gửi đi ngay.',
      },
      {
        title: 'Bàn phím',
        body: 'Tab vào bàn cờ, dùng phím mũi tên để di chuyển, Enter hoặc Space để đặt quân. Mỗi ô đều đọc được bằng screen reader.',
      },
      {
        title: 'Quân mờ nhạt sau khi gửi',
        body: 'Đó là quân đang chờ server xác nhận. Server là nơi quyết định nước đi hợp lệ — nếu bị từ chối, quân mờ biến mất kèm lời giải thích.',
      },
    ],
  },
  {
    id: 'turn',
    title: 'Lượt và màu quân',
    summary: 'Bạn không cần nhớ mình cầm màu gì — dòng trạng thái trên bàn luôn ghi rõ.',
    steps: [
      {
        title: 'Đen luôn đi trước',
        body: 'Đen là quân có chấm sáng ở giữa, Trắng là quân trơn có viền. Hai màu khác nhau cả hình dạng, không chỉ khác màu.',
      },
      {
        title: 'Chỉ đi được khi tới lượt',
        body: 'Dòng trạng thái ghi “Bạn là Đen” hoặc “Bạn là Trắng”, kèm lượt của ai. Chạm khi chưa tới lượt sẽ bị từ chối và có thông báo, không im lặng nuốt nước.',
      },
      {
        title: 'Đấu lại thì đổi bên',
        body: 'Sau khi ván kết thúc, bấm “Đấu lại” trong cùng phòng. Người vừa đi sau sẽ đi trước ở ván mới, để hai bên công bằng.',
      },
      {
        title: 'Người thứ ba là khán giả',
        body: 'Phòng đã đủ hai người thì người mở link sau chỉ xem được, không chen vào được. Họ vẫn thấy bàn cập nhật theo từng nước.',
      },
    ],
    link: { href: '/rules', label: 'Xem luật đầy đủ' },
  },
  {
    id: 'win',
    title: 'Khi nào thắng',
    summary:
      'CaroDuo chơi luật caro Việt Nam: 5 quân liên tiếp là thắng, trừ khi cả hai đầu đều bị chặn.',
    steps: [
      {
        title: '5 quân liên tiếp — ngang, dọc hoặc chéo',
        body: 'Không cần đúng 5 ô trống hai bên. Chỉ cần một đầu còn trống là đủ thắng.',
      },
      {
        title: 'Cả hai đầu bị chặn thì không thắng',
        body: 'Đây là điểm khác biệt lớn nhất so với Gomoku quốc tế. Một hàng 5 quân bị chặn hai đầu vẫn chỉ là hàng 5 quân.',
      },
      {
        title: 'Chuỗi 6 quân trở lên',
        body: 'Chuỗi dài không tự thắng. Hệ thống xét mọi đoạn con dài đúng 5 trong chuỗi đó — có đoạn chỉ bị chặn một đầu thì thắng.',
      },
      {
        title: 'Bàn đầy mà không ai đủ 5',
        body: 'Ván hoà. Không ai bị trừ điểm, không ai mất chuỗi thắng.',
      },
    ],
    link: { href: '/rules', label: 'Bảng luật R1–R8 có minh hoạ' },
  },
  {
    id: 'match',
    title: 'Ghép người thật hoạt động thế nào',
    summary: `Chờ tối đa ${GUIDE_LABELS.matchTimeout}. Hết thời gian đó bạn luôn có lựa chọn, không bị treo.`,
    steps: [
      {
        title: 'Ưu tiên người gần trình độ',
        body: 'Hệ thống so tỉ lệ thắng của hai người. Chênh lệch nhỏ được ghép trước; chờ càng lâu thì điều kiện càng nới rộng để bạn không phải đợi mãi.',
      },
      {
        title: 'Chỉ ghép cùng luật và cùng cỡ bàn',
        body: 'Phòng luật Việt Nam không bị ghép với phòng Standard, bàn 15 không bị ghép với bàn 19. Không có bất ngờ sau khi vào bàn.',
      },
      {
        title: `Hết ${GUIDE_LABELS.matchTimeout}`,
        body: 'Hiện hai nút: “Tiếp tục chờ” hoặc “Chơi với AI”. Chọn AI là vào bàn ngay, không mất lượt chờ đã bỏ ra.',
      },
      {
        title: 'Bấm hai lần không sao',
        body: 'Lần bấm thứ hai bị bỏ qua. Bạn không thể bị đưa vào hai bàn cùng lúc, và không ai bị bỏ rơi trong một bàn chỉ có một người.',
      },
    ],
  },
  {
    id: 'connection',
    title: 'Mất mạng, đóng tab, đối thủ biến mất',
    summary: 'Ván nằm ở server, không nằm ở trình duyệt — nên đóng tab không làm mất ván.',
    steps: [
      {
        title: 'Mạng của bạn chập chờn',
        body: `Bàn giữ nguyên trạng thái cuối và tự thử kết nối lại tối đa ${GUIDE_LABELS.reconnect}. Kết nối lại xong, bàn được đồng bộ từ server, không phải đi lại nước nào.`,
      },
      {
        title: 'Đối thủ mất kết nối',
        body: `Bạn thấy thông báo và chờ ${GUIDE_LABELS.disconnectGrace} — họ có thể chỉ rớt wifi vài giây. Hết thời gian đó bạn được chọn “Nhận thắng” hoặc chờ tiếp.`,
      },
      {
        title: `Đối thủ không quay lại sau ${GUIDE_LABELS.abandon}`,
        body: 'Hệ thống tự xử bạn thắng, không cần bấm gì và không cần ngồi chờ.',
      },
      {
        title: 'Đóng tab rồi mở lại',
        body: 'Mở lại link phòng (hoặc vào “Ván đang dở” ở trang chủ) là vào lại đúng ván, đúng lượt. Cookie ẩn danh giữ danh tính của bạn.',
      },
    ],
  },
  {
    id: 'modes',
    title: 'Hai cách chơi',
    summary:
      'Chọn khi tạo phòng. Luật và cỡ bàn giữ nguyên trong cả ván, kể cả khi đấu lại.',
    steps: [
      {
        title: 'Đánh ngay',
        body: 'Cả hai cùng online, đi tới khi có người thắng. Phù hợp khi đang rảnh và muốn chơi liền một mạch.',
      },
      {
        title: 'Chơi theo lượt',
        body: 'Ván lưu nhiều ngày. Đi một nước rồi đóng tab được, hôm sau mở lại chơi tiếp. Phù hợp với bạn bè ở múi giờ khác hoặc người không ngồi lâu được.',
      },
    ],
    link: { href: '/new-room', label: 'Chọn chế độ khi tạo phòng' },
  },
] as const

export interface GuideFaq {
  readonly question: string
  readonly answer: string
}

export const GUIDE_FAQ: ReadonlyArray<GuideFaq> = [
  {
    question: 'Chơi có cần đăng ký tài khoản không?',
    answer:
      'Không. CaroDuo chỉ đặt một cookie ẩn danh để giữ ván và lịch sử của bạn. Không email, không mật khẩu, không số điện thoại.',
  },
  {
    question: 'Vì sao chạm một lần mà chưa thấy quân?',
    answer: `Trên điện thoại cần hai lần chạm cùng một ô trong ${DOUBLE_TAP_LABEL}: lần đầu để xem trước, lần hai để đặt. Đây là cách tránh đi nhầm khi vuốt bàn. Trên máy tính chỉ cần một cú click.`,
  },
  {
    question: 'Tôi có 5 quân liền nhau mà không được tính thắng?',
    answer:
      'Nhiều khả năng cả hai đầu đều đã bị chặn. Luật caro Việt Nam chỉ tính thắng khi còn ít nhất một đầu trống — khác với Gomoku quốc tế.',
  },
  {
    question: 'Bạn tôi mở link mà không thấy bàn?',
    answer:
      'Kiểm tra link còn nguyên mã 6 số ở cuối. Phòng đã kết thúc hoặc quá hạn sẽ báo “phòng đã hết hạn” kèm nút tạo phòng mới.',
  },
  {
    question: 'Chơi trên điện thoại có được không?',
    answer:
      'Được, và đây là cách chơi chính. Bàn cờ tự co giãn theo màn hình, chạm là đi, không cần xoay ngang hay phóng to.',
  },
  {
    question: 'Mất mạng giữa ván thì có bị xử thua không?',
    answer: `Không ngay. Bạn có ${GUIDE_LABELS.disconnectGrace} để quay lại; sau đó đối thủ mới có nút nhận thắng. Nếu cả hai đều không quay lại, ván tự đóng sau ${GUIDE_LABELS.abandon}.`,
  },
] as const
