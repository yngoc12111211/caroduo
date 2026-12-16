/**
 * Trang luật chơi — story 7-3 (F-17). SSR tĩnh, không client, không DB.
 *
 * ── Đây là trang SEO chính của sản phẩm ──────────────────────────────────
 * Người tìm "luật caro" phải tìm thấy trang này. Vì vậy: nội dung nằm trong
 * HTML server-render (không phụ thuộc JS), heading đúng thứ bậc, mỗi bảng có
 * caption mô tả, và có JSON-LD để Google hiểu cấu trúc.
 *
 * ── Nội dung lấy từ `shared/rule-sheet.ts` ────────────────────────────────
 * Không viết luật thẳng vào JSX: dữ liệu ở đó có test PARITY với
 * `core/rules/rulesets.ts` + chạy engine thật trên pattern minh hoạ. Nếu ai sửa
 * engine mà quên trang luật, test đỏ.
 */

import Link from 'next/link'

import { tapLink } from '../../client/ui/tap'
import {
  COMPARISON_ROWS,
  RULESET_SUMMARIES,
  RULE_ROWS,
  parsePattern,
  type MiniCell,
  type RuleOutcome,
} from '../../shared/rule-sheet'
import { ogMetadata, SITE_URL } from '../../shared/og-meta'

export const metadata = {
  ...ogMetadata('rules', '/rules'),
  alternates: { canonical: '/rules' },
  robots: { index: true, follow: true },
}

const mainStyle: React.CSSProperties = {
  minHeight: '100svh',
  margin: 0,
  padding: '24px 16px 56px',
  boxSizing: 'border-box',
  background: '#f5f3ec',
}

const wrap: React.CSSProperties = { maxWidth: 720, margin: '0 auto', display: 'grid', gap: 28 }

const h2Style: React.CSSProperties = {
  margin: 0,
  font: '700 21px/1.3 system-ui, sans-serif',
  color: '#1b2a22',
}

/** Link điều hướng cuối trang — 44px vùng chạm (NFR-A2). */
const navLink: React.CSSProperties = {
  ...tapLink,
  color: '#1f7a3d',
  font: '600 14px/1.4 system-ui, sans-serif',
}

const pStyle: React.CSSProperties = {
  margin: 0,
  color: '#5c6b61',
  font: '400 15px/1.6 system-ui, sans-serif',
}

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  background: '#fff',
  borderRadius: 12,
  overflow: 'hidden',
  font: '400 14px/1.5 system-ui, sans-serif',
}

const thStyle: React.CSSProperties = {
  padding: '10px 12px',
  textAlign: 'left',
  background: '#eef3ee',
  color: '#1b2a22',
  font: '700 13px/1.4 system-ui, sans-serif',
  borderBottom: '1px solid #d7ded8',
  verticalAlign: 'top',
}

const tdStyle: React.CSSProperties = {
  padding: '10px 12px',
  color: '#3c4a41',
  borderBottom: '1px solid #eef0ec',
  verticalAlign: 'top',
}

const badgeBase: React.CSSProperties = {
  display: 'inline-block',
  padding: '3px 9px',
  borderRadius: 999,
  font: '700 11px/1.5 system-ui, sans-serif',
  whiteSpace: 'nowrap',
}

const BADGE_COLOR: Record<RuleOutcome, React.CSSProperties> = {
  win: { background: '#e3f5e8', color: '#146b32' },
  'no-win': { background: '#fdeaea', color: '#96201f' },
  draw: { background: '#eef0ec', color: '#4b554e' },
  info: { background: '#e8eefc', color: '#274a8a' },
}

const CELL_COLOR: Record<MiniCell, string> = {
  black: '#1b2a22',
  white: '#f7f5ef',
  empty: '#f0eee6',
}

/** Minh hoạ một hàng 7 ô — CSS thuần, không ảnh (D3). */
function MiniRow({ pattern }: { pattern: string }) {
  const cells = parsePattern(pattern)
  return (
    <div
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        gap: 3,
        padding: 4,
        borderRadius: 8,
        background: '#e8e2d4',
      }}
    >
      {cells.map((cell, index) => (
        <span
          key={index}
          style={{
            position: 'relative',
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: CELL_COLOR[cell],
            border: cell === 'white' ? '1px solid #c9c2b2' : '1px solid transparent',
            boxSizing: 'border-box',
          }}
        >
          {/* NFR-A5 — quân Đen có chấm, quân Trắng trơn: không dùng màu làm
              tín hiệu duy nhất. Chấm là element thật (không ::before) để test. */}
          {cell === 'black' ? (
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                width: 5,
                height: 5,
                left: 5,
                top: 5,
                background: '#f0e6d2',
              }}
            />
          ) : null}
        </span>
      ))}
    </div>
  )
}

/** JSON-LD: Google hiểu đây là trang giải thích + FAQ luật (D4). */
function buildJsonLd(): string {
  const faq = RULE_ROWS.filter((row) => row.outcome !== 'info').map((row) => ({
    '@type': 'Question',
    name: `${row.situation} thì sao?`,
    acceptedAnswer: {
      '@type': 'Answer',
      text: `${row.verdict}. ${row.note}`,
    },
  }))

  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}/rules`,
        name: 'Luật chơi caro Việt Nam — CaroDuo',
        description:
          'Bảng luật caro Việt Nam R1–R8: chặn hai đầu không thắng, overline xét theo đoạn 5, so sánh với luật quốc tế.',
        inLanguage: 'vi',
        isPartOf: { '@type': 'WebSite', name: 'CaroDuo', url: SITE_URL },
      },
      { '@type': 'FAQPage', mainEntity: faq },
    ],
  })
}

export default function RulesPage() {
  return (
    <main style={mainStyle}>
      <script
        type="application/ld+json"
        // Nội dung là hằng số do mình viết, không phải input người dùng.
        dangerouslySetInnerHTML={{ __html: buildJsonLd() }}
      />
      <div style={wrap}>
        <header style={{ display: 'grid', gap: 10 }}>
          <p style={{ ...pStyle, font: '600 13px/1.4 system-ui, sans-serif', color: '#1f7a3d' }}>
            Luật chơi
          </p>
          <h1 style={{ margin: 0, font: '700 30px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            Luật caro Việt Nam
          </h1>
          {/*
            Link từng nằm GIỮA câu ⇒ hộp chạm chỉ cao 20px, bấm trên điện thoại
            hay trượt (đo thật 2026-12-15). Tách thành dòng riêng: câu giữ nguyên
            nghĩa, còn link có đủ 44px (NFR-A2).
          */}
          <p style={pStyle}>
            Mới chơi lần đầu? Hướng dẫn từng bước chỉ cách bấm vào đâu, đi nước thế
            nào, khi nào thắng.
          </p>
          <Link href="/how-to-play" style={navLink}>
            Xem hướng dẫn từng bước →
          </Link>
          <p style={pStyle}>
            CaroDuo chơi đúng luật caro Việt Nam — điểm khác biệt lớn nhất là{' '}
            <strong>luật chặn hai đầu</strong>: một hàng 5 quân chỉ bị coi là thua khi{' '}
            <em>cả hai đầu</em> đều bị chặn. Dưới đây là toàn bộ luật, kèm ví dụ minh hoạ và
            bảng so sánh với các luật quốc tế.
          </p>
        </header>

        <section style={{ display: 'grid', gap: 12 }} aria-labelledby="rules-table-heading">
          <h2 id="rules-table-heading" style={h2Style}>
            Bảng luật R1–R8
          </h2>
          <p style={pStyle}>
            Ô tròn đen là quân của bạn, ô tròn trắng là quân đối thủ chặn đầu, ô trống là chỗ
            còn đi được.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <caption style={{ captionSide: 'bottom', paddingTop: 8, textAlign: 'left', color: '#5c6b61', font: '400 12px/1.5 system-ui, sans-serif' }}>
                Bảng luật caro Việt Nam áp dụng cho mọi kích thước bàn (R8).
              </caption>
              <thead>
                <tr>
                  <th scope="col" style={thStyle}>Mã</th>
                  <th scope="col" style={thStyle}>Tình huống</th>
                  <th scope="col" style={thStyle}>Kết quả</th>
                  <th scope="col" style={thStyle}>Minh hoạ</th>
                </tr>
              </thead>
              <tbody>
                {RULE_ROWS.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" style={{ ...tdStyle, font: '700 13px/1.4 system-ui, sans-serif', color: '#1b2a22', whiteSpace: 'nowrap' }}>
                      {row.id}
                    </th>
                    <td style={tdStyle}>
                      <strong style={{ display: 'block', color: '#1b2a22', font: '600 14px/1.5 system-ui, sans-serif' }}>
                        {row.situation}
                      </strong>
                      <span style={{ color: '#5c6b61', font: '400 13px/1.55 system-ui, sans-serif' }}>
                        {row.note}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <span style={{ ...badgeBase, ...BADGE_COLOR[row.outcome] }}>{row.verdict}</span>
                    </td>
                    <td style={tdStyle}>
                      {row.pattern === undefined ? (
                        <span style={{ color: '#a8b0a9', font: '400 13px/1.4 system-ui, sans-serif' }}>
                          —
                        </span>
                      ) : (
                        <MiniRow pattern={row.pattern} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ display: 'grid', gap: 12 }} aria-labelledby="overline-heading">
          <h2 id="overline-heading" style={h2Style}>
            Vì sao 6 quân lại không tự thắng?
          </h2>
          <p style={pStyle}>
            Đây là chỗ nhiều người chơi nhầm. Luật Việt Nam đánh giá{' '}
            <strong>mọi đoạn con dài đúng 5</strong> trong một chuỗi liền mạch, không phải chỉ
            chuỗi dài nhất. Vì vậy:
          </p>
          <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, color: '#3c4a41', font: '400 15px/1.6 system-ui, sans-serif' }}>
            <li>
              <code style={{ background: '#eef0ec', padding: '1px 6px', borderRadius: 5 }}>_XXXXXX_</code>{' '}
              — <strong>thắng</strong>: có đoạn 5 chỉ bị chặn một đầu, thỏa R2.
            </li>
            <li>
              <code style={{ background: '#eef0ec', padding: '1px 6px', borderRadius: 5 }}>OXXXXXXO</code>{' '}
              — <strong>không thắng</strong>: mọi đoạn 5 đều bị chặn hai đầu, rơi vào R3.
            </li>
          </ul>
          <p style={pStyle}>
            Điều này giữ đúng tinh thần “chặn hai đầu”: chỉ thua khi cả hai đầu bị chặn.
          </p>
        </section>

        <section style={{ display: 'grid', gap: 12 }} aria-labelledby="compare-heading">
          <h2 id="compare-heading" style={h2Style}>
            So sánh với luật quốc tế
          </h2>
          <p style={pStyle}>
            Nếu bạn từng chơi Gomoku trên các nền tảng khác, bảng này giải thích vì sao kết quả
            đôi khi khác.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th scope="col" style={thStyle}>Tình huống</th>
                  <th scope="col" style={thStyle}>Caro VN</th>
                  <th scope="col" style={thStyle}>Standard</th>
                  <th scope="col" style={thStyle}>Free-style</th>
                  <th scope="col" style={thStyle}>Renju</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.situation}>
                    <th scope="row" style={{ ...tdStyle, font: '600 13px/1.5 system-ui, sans-serif', color: '#1b2a22' }}>
                      {row.situation}
                    </th>
                    <td style={{ ...tdStyle, color: '#146b32', fontWeight: 600 }}>{row.vn}</td>
                    <td style={tdStyle}>{row.standard}</td>
                    <td style={tdStyle}>{row.freestyle}</td>
                    <td style={tdStyle}>{row.renju}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ display: 'grid', gap: 12 }} aria-labelledby="rulesets-heading">
          <h2 id="rulesets-heading" style={h2Style}>
            Chọn luật khi tạo phòng
          </h2>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 10 }}>
            {RULESET_SUMMARIES.map((ruleset) => (
              <li
                key={ruleset.id}
                style={{
                  display: 'grid',
                  gap: 4,
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1px solid #d7ded8',
                  background: '#fff',
                }}
              >
                <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <strong style={{ font: '700 15px/1.3 system-ui, sans-serif', color: '#1b2a22' }}>
                    {ruleset.name}
                  </strong>
                  {!ruleset.available && (
                    <span style={{ ...badgeBase, background: '#fff2d6', color: '#7a5600' }}>
                      Sắp có ở v1.1
                    </span>
                  )}
                </span>
                <span style={{ color: '#5c6b61', font: '400 14px/1.55 system-ui, sans-serif' }}>
                  {ruleset.tagline}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section style={{ display: 'grid', gap: 12 }} aria-labelledby="play-heading">
          <h2 id="play-heading" style={h2Style}>
            Chơi thử
          </h2>
          <p style={pStyle}>
            Đã nắm luật? Mở link là chơi được ngay — không cần tải app, không cần đăng ký.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link
              href="/new-room"
              style={{
                display: 'inline-grid',
                placeItems: 'center',
                minHeight: 48,
                padding: '12px 18px',
                borderRadius: 10,
                background: '#1f7a3d',
                color: '#fff',
                font: '700 16px/1.2 system-ui, sans-serif',
                textDecoration: 'none',
              }}
            >
              Tạo phòng chơi ngay
            </Link>
            <Link
              href="/board"
              style={{
                display: 'inline-grid',
                placeItems: 'center',
                minHeight: 48,
                padding: '12px 18px',
                borderRadius: 10,
                border: '1px solid #1f7a3d',
                color: '#1f7a3d',
                font: '600 16px/1.2 system-ui, sans-serif',
                textDecoration: 'none',
              }}
            >
              Xem thử bàn cờ
            </Link>
          </div>
        </section>

        <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap', paddingTop: 8 }}>
          <Link href="/" style={navLink}>
            ← Trang chủ
          </Link>
          <Link href="/leaderboard" style={navLink}>
            Xếp hạng tuần →
          </Link>
        </nav>
      </div>
    </main>
  )
}
