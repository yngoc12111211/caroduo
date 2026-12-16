/**
 * Trang "Cách chơi" — SSR tĩnh, không client, không DB.
 *
 * ── Quan hệ với `/rules` ──────────────────────────────────────────────────
 * `/rules` trả lời "luật là gì" (R1–R8, bảng so sánh). Trang này trả lời "tôi
 * phải bấm vào đâu" — nên nó đứng TRƯỚC `/rules` trong hành trình người mới.
 * Hai trang liên kết hai chiều, không lặp nội dung.
 *
 * ── Cùng nguyên tắc với trang luật ───────────────────────────────────────
 * Nội dung nằm ở `shared/how-to-play.ts`, không viết thẳng trong JSX: các con
 * số (1,5s, 15s, 60s, 10 phút, 8 lần) có test parity với hằng số thật trong
 * code. HTML server-render đủ để crawler đọc, có JSON-LD `HowTo` + `FAQPage`.
 */

import Link from 'next/link'

import { tapLink } from '../../client/ui/tap'
import { GUIDE_FAQ, GUIDE_LABELS, GUIDE_SECTIONS } from '../../shared/how-to-play'
import { ogMetadata, SITE_URL } from '../../shared/og-meta'

export const metadata = {
  ...ogMetadata('howToPlay', '/how-to-play'),
  alternates: { canonical: '/how-to-play' },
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

const pStyle: React.CSSProperties = {
  margin: 0,
  color: '#5c6b61',
  font: '400 15px/1.6 system-ui, sans-serif',
}

const cardListStyle: React.CSSProperties = {
  margin: 0,
  padding: 0,
  listStyle: 'none',
  display: 'grid',
  gap: 10,
}

const cardStyle: React.CSSProperties = {
  display: 'grid',
  gap: 4,
  padding: '12px 14px',
  borderRadius: 12,
  border: '1px solid #d7ded8',
  background: '#fff',
}

const numberBadge: React.CSSProperties = {
  display: 'inline-grid',
  placeItems: 'center',
  width: 22,
  height: 22,
  borderRadius: '50%',
  background: '#eef3ee',
  color: '#1f7a3d',
  font: '700 12px/1 system-ui, sans-serif',
}

const linkStyle: React.CSSProperties = {
  ...tapLink,
  color: '#1f7a3d',
  font: '600 14px/1.4 system-ui, sans-serif',
}

const primaryCta: React.CSSProperties = {
  display: 'inline-grid',
  placeItems: 'center',
  minHeight: 48,
  padding: '12px 18px',
  borderRadius: 10,
  background: '#1f7a3d',
  color: '#fff',
  font: '700 16px/1.2 system-ui, sans-serif',
  textDecoration: 'none',
}

const secondaryCta: React.CSSProperties = {
  display: 'inline-grid',
  placeItems: 'center',
  minHeight: 48,
  padding: '12px 18px',
  borderRadius: 10,
  border: '1px solid #1f7a3d',
  color: '#1f7a3d',
  font: '600 16px/1.2 system-ui, sans-serif',
  textDecoration: 'none',
}

/** JSON-LD: `HowTo` để Google hiểu đây là hướng dẫn, `FAQPage` cho câu hỏi. */
function buildJsonLd(): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        '@id': `${SITE_URL}/how-to-play`,
        name: 'Cách chơi caro trên CaroDuo',
        description:
          'Cách vào bàn, cách đi một nước trên điện thoại và máy tính, khi nào thắng theo luật caro Việt Nam, và chuyện gì xảy ra khi mất kết nối.',
        inLanguage: 'vi',
        totalTime: 'PT2M',
        step: GUIDE_SECTIONS.map((section, index) => ({
          '@type': 'HowToStep',
          position: index + 1,
          name: section.title,
          text: section.summary,
          url: `${SITE_URL}/how-to-play#${section.id}`,
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: GUIDE_FAQ.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  })
}

export default function HowToPlayPage() {
  return (
    <main style={mainStyle}>
      <script
        type="application/ld+json"
        // Hằng số do mình viết, không phải input người dùng.
        dangerouslySetInnerHTML={{ __html: buildJsonLd() }}
      />
      <div style={wrap}>
        <header style={{ display: 'grid', gap: 10 }}>
          <p style={{ ...pStyle, font: '600 13px/1.4 system-ui, sans-serif', color: '#1f7a3d' }}>
            Hướng dẫn
          </p>
          <h1 style={{ margin: 0, font: '700 30px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            Cách chơi caro trên CaroDuo
          </h1>
          <p style={pStyle}>
            Mở link là vào bàn — không cài app, không đăng ký. Dưới đây là toàn bộ những gì bạn
            cần biết để chơi ván đầu tiên: bấm vào đâu, đi nước thế nào, khi nào thắng, và
            chuyện gì xảy ra khi mạng chập chờn.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link href="/new-room" style={primaryCta}>
              Tạo phòng chơi ngay
            </Link>
            <Link href="/" style={secondaryCta}>
              Chơi với AI trước
            </Link>
          </div>
        </header>

        {GUIDE_SECTIONS.map((section) => (
          <section
            key={section.id}
            id={section.id}
            style={{ display: 'grid', gap: 12 }}
            aria-labelledby={`${section.id}-heading`}
          >
            <h2 id={`${section.id}-heading`} style={h2Style}>
              {section.title}
            </h2>
            <p style={pStyle}>{section.summary}</p>
            <ol style={cardListStyle}>
              {section.steps.map((step, index) => (
                <li key={step.title} style={cardStyle}>
                  <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={numberBadge} aria-hidden="true">
                      {index + 1}
                    </span>
                    <strong style={{ font: '700 15px/1.35 system-ui, sans-serif', color: '#1b2a22' }}>
                      {step.title}
                    </strong>
                  </span>
                  <span style={{ paddingLeft: 30, color: '#5c6b61', font: '400 14px/1.6 system-ui, sans-serif' }}>
                    {step.body}
                  </span>
                </li>
              ))}
            </ol>
            {section.link === undefined ? null : (
              <p style={{ margin: 0 }}>
                <Link href={section.link.href} style={linkStyle}>
                  {section.link.label} →
                </Link>
              </p>
            )}
          </section>
        ))}

        <section style={{ display: 'grid', gap: 12 }} aria-labelledby="cheat-heading">
          <h2 id="cheat-heading" style={h2Style}>
            Bảng tóm tắt
          </h2>
          <p style={pStyle}>
            In ra dán cạnh máy nếu bạn mới chơi. Đây đúng là những con số hệ thống đang dùng.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                background: '#fff',
                borderRadius: 12,
                overflow: 'hidden',
                font: '400 14px/1.5 system-ui, sans-serif',
              }}
            >
              <caption
                style={{
                  captionSide: 'bottom',
                  paddingTop: 8,
                  textAlign: 'left',
                  color: '#5c6b61',
                  font: '400 12px/1.5 system-ui, sans-serif',
                }}
              >
                Thời gian tính từ lúc sự kiện bắt đầu, không phải từ lúc bạn mở trang.
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    style={{
                      padding: '10px 12px',
                      textAlign: 'left',
                      background: '#eef3ee',
                      color: '#1b2a22',
                      font: '700 13px/1.4 system-ui, sans-serif',
                      borderBottom: '1px solid #d7ded8',
                    }}
                  >
                    Việc bạn làm
                  </th>
                  <th
                    scope="col"
                    style={{
                      padding: '10px 12px',
                      textAlign: 'left',
                      background: '#eef3ee',
                      color: '#1b2a22',
                      font: '700 13px/1.4 system-ui, sans-serif',
                      borderBottom: '1px solid #d7ded8',
                    }}
                  >
                    Con số
                  </th>
                </tr>
              </thead>
              <tbody>
                <CheatRow
                  what="Chạm lần hai để đặt quân (điện thoại)"
                  value={GUIDE_LABELS.doubleTap}
                />
                <CheatRow
                  what="Chờ tối đa khi ghép người thật"
                  value={GUIDE_LABELS.matchTimeout}
                />
                <CheatRow
                  what="Đối thủ rớt mạng — chờ trước khi được nhận thắng"
                  value={GUIDE_LABELS.disconnectGrace}
                />
                <CheatRow
                  what="Đối thủ không quay lại — hệ thống tự xử thắng"
                  value={GUIDE_LABELS.abandon}
                />
                <CheatRow
                  what="Tự thử kết nối lại khi mạng của bạn chập chờn"
                  value={GUIDE_LABELS.reconnect}
                />
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ display: 'grid', gap: 12 }} aria-labelledby="faq-heading">
          <h2 id="faq-heading" style={h2Style}>
            Câu hỏi hay gặp
          </h2>
          <dl style={{ margin: 0, display: 'grid', gap: 10 }}>
            {GUIDE_FAQ.map((item) => (
              <div key={item.question} style={cardStyle}>
                <dt style={{ font: '700 15px/1.35 system-ui, sans-serif', color: '#1b2a22' }}>
                  {item.question}
                </dt>
                <dd style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.6 system-ui, sans-serif' }}>
                  {item.answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section style={{ display: 'grid', gap: 12 }} aria-labelledby="next-heading">
          <h2 id="next-heading" style={h2Style}>
            Sẵn sàng chơi
          </h2>
          <p style={pStyle}>
            Bạn đã biết đủ để chơi ván đầu. Muốn hiểu sâu hơn vì sao có nước bị coi là không
            thắng, đọc bảng luật — có minh hoạ từng trường hợp.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link href="/new-room" style={primaryCta}>
              Tạo phòng chơi ngay
            </Link>
            <Link href="/rules" style={secondaryCta}>
              Đọc luật có minh hoạ
            </Link>
          </div>
        </section>

        <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap', paddingTop: 8 }}>
          <Link href="/" style={linkStyle}>
            ← Trang chủ
          </Link>
          <Link href="/rules" style={linkStyle}>
            Luật chơi →
          </Link>
          <Link href="/leaderboard" style={linkStyle}>
            Xếp hạng tuần →
          </Link>
        </nav>
      </div>
    </main>
  )
}

function CheatRow({ what, value }: { what: string; value: string }) {
  const td: React.CSSProperties = {
    padding: '10px 12px',
    color: '#3c4a41',
    borderBottom: '1px solid #eef0ec',
    verticalAlign: 'top',
  }
  return (
    <tr>
      <th scope="row" style={{ ...td, font: '600 13px/1.5 system-ui, sans-serif', color: '#1b2a22' }}>
        {what}
      </th>
      <td style={{ ...td, font: '700 14px/1.5 system-ui, sans-serif', color: '#1f7a3d', whiteSpace: 'nowrap' }}>
        {value}
      </td>
    </tr>
  )
}
