/**
 * Trang chính sách quyền riêng tư — NFR-C1/C4, story 7-3/7-6.
 *
 * SSR tĩnh, KHÔNG đọc cookie, KHÔNG query DB, KHÔNG client JS. Nội dung mô tả
 * đúng những gì code thực sự làm (xem `src/middleware.ts`, `src/server/session.ts`,
 * `src/server/repo/players.ts`, `src/server/repo/ad-rewards.ts`):
 *   - Cookie `caroduo_pid` = UUID v4 + HMAC-SHA256, httpOnly, SameSite=Lax,
 *     1 năm, `secure` trong production. Không localStorage làm credential.
 *   - DB lưu anonymous ID + dữ liệu ván (move_log, kết quả) + streak bài ngày
 *     + cờ bất thường để review thủ công (F-20 AC4). Không IP, không email,
 *     không fingerprint, không tên thật, không số điện thoại.
 *   - Tên hiển thị là tuỳ chọn, tự đặt, không bắt buộc.
 *   - Ads: chỉ rewarded ad, phát sau khi người xem chủ động bấm; ad network
 *     tuân thủ chính sách trẻ em khi người dùng khai báo < 18 (NFR-C2),
 *     không dùng personalized ads cho người chưa thành niên.
 *   - "Xóa dữ liệu của tôi" gọi POST /api/session/delete: anonymize trong DB
 *     (xoá consent/tên/cờ/streak, giữ lịch sử của đối thủ), xoá cookie ngay;
 *     hoàn tất < 24h (NFR-S6).
 */

import Link from 'next/link'

import { tapLink } from '../../client/ui/tap'
import { ogMetadata } from '../../shared/og-meta'

export const metadata = {
  ...ogMetadata('privacy', '/privacy'),
  alternates: { canonical: '/privacy' },
  robots: { index: true, follow: true },
}

const mainStyle: React.CSSProperties = {
  minHeight: '100svh',
  margin: 0,
  padding: '24px 16px 56px',
  boxSizing: 'border-box',
  background: '#f5f3ec',
}

const wrap: React.CSSProperties = { maxWidth: 720, margin: '0 auto', display: 'grid', gap: 24 }

const h2Style: React.CSSProperties = {
  margin: '8px 0 0',
  font: '700 20px/1.3 system-ui, sans-serif',
  color: '#1b2a22',
}

const pStyle: React.CSSProperties = {
  margin: 0,
  color: '#3c4a41',
  font: '400 15px/1.6 system-ui, sans-serif',
}

const noteStyle: React.CSSProperties = {
  padding: '12px 14px',
  borderRadius: 12,
  border: '1px solid #d7ded8',
  background: '#fff',
  ...pStyle,
}

const backLink: React.CSSProperties = {
  ...tapLink,
  color: '#1f7a3d',
  font: '600 14px/1.4 system-ui, sans-serif',
}

export default function PrivacyPage() {
  return (
    <main style={mainStyle}>
      <div style={wrap}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, font: '700 28px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            Quyền riêng tư
          </h1>
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Cập nhật 12/12/2026 — Không đăng ký. Không bán dữ liệu.
          </p>
        </header>

        <section style={{ display: 'grid', gap: 8 }}>
          <h2 style={h2Style}>1. Chúng tôi thu thập gì</h2>
          <p style={pStyle}>
            CaroDuo chỉ dùng một cookie duy nhất, <code>caroduo_pid</code>, chứa một mã UUID ngẫu
            nhiên được ký bằng HMAC-SHA256. Cookie này là <strong>thông tin cần thiết</strong> để
            giữ ván và lịch sử của bạn giữa các lần mở link — không phải cookie quảng cáo, không
            dùng để theo dõi bạn trên trang khác. Chúng tôi không thu thập email, số điện thoại,
            tên thật, địa chỉ IP trong hồ sơ người chơi, hay dấu vân tay thiết bị.
          </p>
          <p style={pStyle}>
            Trong cơ sở dữ liệu, mã ẩn danh đó gắn với: phòng và ván bạn chơi (các nước đi, kết
            quả, thời gian), lịch sử bài caro mỗi ngày và chuỗi giải đúng, tên hiển thị nếu bạn
            tự đặt, lựa chọn độ tuổi nếu bạn khai báo, và cờ bất thường nếu hệ thống phát hiện
            chuỗi thắng bất thường để <strong>review thủ công</strong> (không tự khoá tài khoản).
          </p>
          <p style={noteStyle}>
            Chỉ &ldquo;Đen/Trắng&rdquo;, tên hiển thị và các thông tin bạn tự cung cấp được hiện ra. Mã UUID
            của bạn và của đối thủ không bao giờ bị ghi vào HTML công khai.
          </p>
          <p style={pStyle}>
            Trình duyệt còn lưu một lựa chọn nhỏ trong <code>localStorage</code>: bật hay tắt nhạc nền
            (khoá <code>caroduo_music</code>) và kiểu nhạc đã chọn — Ballad, Chill, Lo-fi hay Valse
            (khoá <code>caroduo_music_style</code>). Giá trị này chỉ để nhớ ý thích trên máy bạn - không phải
            định danh, không gửi lên server, và mất khi bạn xoá dữ liệu trang.
          </p>
        </section>

        <section style={{ display: 'grid', gap: 8 }}>
          <h2 style={h2Style}>2. Vì sao dùng cookie này</h2>
          <p style={pStyle}>
            Để bạn mở lại link là chơi tiếp đúng ván, xem lịch sử, và nhận gợi ý sau khi xem quảng
            cáo. Cookie được đặt ở chế độ <code>httpOnly</code> (JavaScript không đọc được),
            <code> SameSite=Lax</code> (vẫn hoạt động khi mở link từ Zalo/Facebook), và
            <code> secure</code> trên HTTPS. Thời hạn 1 năm. Mọi nước đi đều do server kiểm tra;
            cookie là nguồn quyết định duy nhất, không phải <code>localStorage</code> — bạn không
            thể mạo danh người khác bằng cách sửa dữ liệu trình duyệt.
          </p>
          <p style={pStyle}>
            Vì chỉ có một cookie cần thiết, CaroDuo không hiển thị banner xin đồng ý cookie phức
            tạp. Trang này là thông báo rõ ràng theo NFR-C4. Nếu bạn xoá cookie, chúng tôi coi đó
            là bạn muốn ẩn danh: một mã mới sẽ được tạo ở lần mở tiếp, và bạn sẽ không thấy lịch
            sử cũ.
          </p>
        </section>

        <section style={{ display: 'grid', gap: 8 }}>
          <h2 style={h2Style}>3. Quảng cáo</h2>
          <p style={pStyle}>
            Chúng tôi dùng quảng cáo có thưởng (rewarded ad) để đổi lấy gợi ý nước đi trong ván đã
            kết thúc. Bạn chủ động bấm &ldquo;Xem quảng cáo để xem gợi ý&rdquo;; quảng cáo không tự phát,
            không hiển thị trong lúc đang đánh. Tối đa 3 lượt thưởng mỗi ngày. Việc bạn xem hay
            không xem không ảnh hưởng đến kết quả trận đấu.
          </p>
          <p style={pStyle}>
            Nếu bạn khai báo dưới 18 tuổi, chúng tôi chỉ dùng nhà mạng quảng cáo được duyệt cho
            người chưa thành niên và tắt quảng cáo cá nhân hoá (TFAT=2). Chúng tôi không bán dữ
            liệu người chơi cho bên thứ ba, và không dùng dữ liệu ván để huấn luyện AI.
          </p>
        </section>

        <section style={{ display: 'grid', gap: 8 }}>
          <h2 style={h2Style}>4. Chia sẻ với ai</h2>
          <p style={pStyle}>
            Dữ liệu nằm trên cơ sở dữ liệu tự host của CaroDuo. Chúng tôi chỉ chia sẻ với nhà mạng
            quảng cáo khi bạn xem quảng cáo có thưởng, và chỉ với thông tin tối thiểu cần xác nhận
            lượt xem. Không có bên thứ ba nào nhận lịch sử ván hay mã định danh của bạn để theo
            dõi. Chúng tôi không bán dữ liệu.
          </p>
        </section>

        <section style={{ display: 'grid', gap: 8 }}>
          <h2 style={h2Style}>5. Xoá dữ liệu của bạn</h2>
          <p style={pStyle}>
            Trang chủ có nút &ldquo;Xóa dữ liệu của tôi&rdquo;. Khi bấm, hệ thống đánh dấu mã của bạn là đã
            ẩn danh, xoá tên hiển thị, lựa chọn độ tuổi, lịch sử bài ngày và cờ review, rồi xoá
            cookie ngay lập tức. Ván đã chơi được giữ lại dưới dạng ẩn danh để không phá lịch sử
            và xếp hạng của đối thủ. Toàn bộ quá trình hoàn tất trong vòng 24 giờ.
          </p>
          <p style={noteStyle}>
            Muốn xoá ngay từ trình duyệt? Xoá cookie của <code>caroduo.com</code> — lần mở tiếp
            sẽ tạo mã hoàn toàn mới.
          </p>
        </section>

        <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Link href="/" style={backLink}>← Trang chủ</Link>
          <Link href="/rules" style={backLink}>Luật chơi →</Link>
        </nav>
      </div>
    </main>
  )
}
