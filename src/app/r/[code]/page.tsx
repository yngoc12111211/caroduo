/**
 * Vào phòng bằng link — story 3-3 AC1.
 *
 * ── SSR resolve, KHÔNG spinner trung gian ─────────────────────────────────
 * Route này là server component: đọc DB + replay + render Board trong cùng
 * request. Client không fetch, không replay (I1). `notFound()` cho mã sai.
 *
 * ── Không tự join / không tạo game ────────────────────────────────────────
 * `buildRoomView` CHỈ đọc. Join thật + WS là story 4-1. Ở đây room waiting
 * hiện bàn trống + nhãn "Đang chờ đối thủ…".
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import type { Metadata } from 'next'
import { ogMetadata } from '../../../shared/og-meta'
import { PLACEMENT_HINT } from '../../../shared/placement-hint'
import { seatStatusLine } from '../../../shared/seat-status-copy'

import { RewardedHint } from '../../../client/ads/RewardedHint'
import { Board } from '../../../client/board/Board'
import { CorrespondenceRoom } from '../../../client/room/CorrespondenceRoom'
import { CorrespondenceSeat } from '../../../client/room/CorrespondenceSeat'
import { LiveRoom } from '../../../client/room/LiveRoom'
import { RematchButton } from '../../../client/room/RematchButton'
import { RoomSeat } from '../../../client/room/RoomSeat'
import { ShareLink } from '../../../client/room/ShareLink'
import { ShareResultButton } from '../../../client/room/ShareResultButton'
import { tapLink } from '../../../client/ui/tap'
import { getDb } from '../../../server/db/pool'
import { winningCellsFor } from '../../../server/repo/replay'
import { buildRoomView, findFinishedGamePlayers, findGamePlayers, findLastMoveAtMs } from '../../../server/repo/room-lookup'
import { seatAvailability } from '../../../server/repo/room-seat'
import { COOKIE_NAME, createSessionConfig, verifyPlayerId } from '../../../server/session'
import { originFromHeaders } from '../../../shared/public-origin'
import { describeResult, resultAnnouncement, resultShareText } from '../../../shared/result-copy'
import { describeSeriesOutcome, seriesContinueLine } from '../../../shared/series-copy'
import {
  roomLabel,
  seriesLimitLabel,
  turnLimitLabel,
  type BestOf,
  type RoomMode,
  type TurnSeconds,
} from '../../../shared/room-options'
import { isValidCode } from '../../../shared/join-code'
import type { RulesetId } from '../../../core/rules/types'
import type { RoomInfo } from '../../../server/repo/room-view'
import type { BoardSize, Player } from '../../../shared/types'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params
  const base = ogMetadata('room')
  const path = `/r/${code}`
  // Mã phòng là link riêng tư: `robots.txt` chặn `/r/`, đây là lớp thứ hai.
  // `ogMetadata` mặc định `url: '/'`; nếu để nguyên thì dán link mời vào Zalo
  // crawler coi đó LÀ TRANG CHỦ (bug 2026-12-02 sửa cho /rules, bỏ sót ở đây —
  // đây chính là mặt chia sẻ chính của sản phẩm nên hậu quả nặng nhất).
  //
  // KHÔNG đặt canonical: `code` tới từ URL do người dùng gõ, nên canonical
  // `/r/<code>` chỉ nhắc lại chính nó — vô nghĩa, và sẽ thành canonical trỏ
  // tới phòng không tồn tại khi mã sai. `noindex,nofollow` là đủ để chặn index.
  return {
    ...base,
    robots: { index: false, follow: false },
    openGraph: { ...base.openGraph, url: path },
  }
}

interface PageProps {
  params: Promise<{ code: string }>
  /** `qp=1` do nút "Chơi ngay" gắn — báo LiveRoom nhận lại socket đã matched. */
  searchParams: Promise<{ qp?: string }>
}

const mainStyle: React.CSSProperties = {
  minHeight: '100svh',
  margin: 0,
  padding: '16px',
  boxSizing: 'border-box',
  background: '#f5f3ec',
}

const cardStyle: React.CSSProperties = {
  maxWidth: 560,
  margin: '0 auto',
  display: 'grid',
  gap: 12,
}

const bannerStyle: React.CSSProperties = {
  padding: '14px 16px',
  borderRadius: 10,
  border: '1px solid #d7b36a',
  background: '#fff8e6',
  color: '#5a430c',
  font: '500 15px/1.5 system-ui, sans-serif',
}

/** Link hành động trong trang phòng — 44px vùng chạm (NFR-A2). */
const linkStyle: React.CSSProperties = {
  ...tapLink,
  color: '#1f7a3d',
  font: '600 15px/1.4 system-ui, sans-serif',
}

function settingsLine(room: RoomInfo): string {
  const ruleSet = room.ruleSet as Parameters<typeof roomLabel>[0]['ruleSet']
  const opening = room.openingRule as Parameters<typeof roomLabel>[0]['opening']
  const base = `${roomLabel({ ruleSet, opening })} · Bàn ${room.boardSize as BoardSize} × ${room.boardSize as BoardSize}`
  const series = seriesLimitLabel({
    mode: room.mode as RoomMode,
    bestOf: room.bestOf as BestOf,
  })
  const turn = turnLimitLabel({
    mode: room.mode as RoomMode,
    turnSeconds: room.turnSeconds as TurnSeconds,
  })
  let line = base
  if (series !== null) line = `${line} · ${series}`
  if (turn !== null) line = `${line} · ${turn}`
  return line
}

export default async function RoomPage({ params, searchParams }: PageProps) {
  const { code: rawCode } = await params
  const { qp } = await searchParams
  const reuseQuickPlaySocket = qp === '1'
  if (!isValidCode(rawCode)) notFound()

  // Đọc view + header song song (header không phụ thuộc DB). Verify cookie Ở
  // SSR để biết người xem là participant hay khán giả — dùng cho cả màn hình
  // kết quả (nút "Đấu lại") lẫn bàn đang chơi. Không tin header do client gửi;
  // không render UUID ra HTML (NFR-S2).
  const [view, headerList] = await Promise.all([
    buildRoomView(getDb(), rawCode),
    headers(),
  ])

  if (view.kind === 'not_found') notFound()

  const config = createSessionConfig()
  const cookieHeader = headerList.get('cookie') ?? undefined
  const rawCookie = cookieHeader?.split(';').map((part) => {
    const index = part.indexOf('=')
    return index > 0 && part.slice(0, index).trim() === COOKIE_NAME
      ? part.slice(index + 1).trim()
      : null
  }).find((value) => value !== null) ?? undefined
  const verified = verifyPlayerId(rawCookie, config)
  const viewerId: string | null = verified.ok && verified.playerId !== null
    ? verified.playerId
    : null

  // Link phòng phải trỏ host THẬT người chơi đang mở, không phải host nội bộ
  // mà app bind (0.0.0.0:3000) — bug gặp 2026-12-01 khi chia sẻ qua tunnel/proxy.
  const shareOrigin = originFromHeaders({ headers: headerList })

  if (view.kind === 'expired') {
    return (
      <main style={mainStyle}>
        <div style={cardStyle}>
          <Banner text="Phòng này đã hết hạn hoặc đã kết thúc. Bạn có thể tạo phòng mới để chơi tiếp." />
          <Link href="/new-room" style={linkStyle}>
            Tạo phòng mới →
          </Link>
        </div>
      </main>
    )
  }

  if (view.kind === 'unsupported_rule') {
    return (
      <main style={mainStyle}>
        <div style={cardStyle}>
          <Banner text="Luật của phòng này sắp có ở v1.1. Hiện bạn có thể tạo phòng với luật Caro Việt Nam, Free-style hoặc Standard." />
          <Link href="/new-room" style={linkStyle}>
            Tạo phòng khác →
          </Link>
        </div>
      </main>
    )
  }

  if (view.kind === 'corrupt_log') {
    return (
      <main style={mainStyle}>
        <div style={cardStyle}>
          <Banner text="Ván này có dữ liệu lỗi, tạm thời không xem được. Vui lòng tạo phòng mới — lỗi đã được ghi nhận." />
        </div>
      </main>
    )
  }

  if (view.kind === 'finished') {
    const finished = await findFinishedGamePlayers(getDb(), view.room.id)
    /**
     * Màu của NGƯỜI XEM — cần cho F-18 AC1 ("thắng/thua/hòa"), không chỉ
     * "Đen thắng". Trước đây màn hình kết quả nói "Trắng thắng" với cả người
     * vừa thua ván AI, vì trang chỉ biết kết quả chứ không biết người xem ngồi
     * ghế nào. Ván AI không có `white_player` nên chỉ khớp được ghế Đen.
     */
    const viewerColor: Player | null =
      viewerId === null || finished === null
        ? null
        : finished.black === viewerId
          ? 'black'
          : finished.white === viewerId
            ? 'white'
            : null
    const isParticipant = viewerColor !== null
    /**
     * Ván solo (người với AI): nút "Đấu lại" tạo ván AI mới trong cùng phòng và
     * KHÔNG chờ ai — không mở SSE/không đổi bên (xem `RematchButton`).
     */
    const isAiGame = finished?.isAi === true

    // Hiện BÀN CUỐI, không chỉ banner: người chơi mở lại link sau khi thắng
    // phải thấy thế cờ kết thúc + ô thắng, thay vì một câu "đã kết thúc".
    const finalState = view.state
    const highlight =
      finalState === undefined
        ? []
        : winningCellsFor(finalState, view.room.ruleSet as RulesetId).map((cell) => ({
            col: cell.col,
            row: cell.row,
          }))
    // D7: status kết quả lấy TỪ games.status (DB), không suy từ bàn cờ.
    // Ván thắng do đối thủ rớt chỉ có vài nước — replay board vẫn 'playing',
    // nhưng DB đã ghi black_win/white_win. Dùng state.status ở đây sẽ hiện
    // sai "Ván này đã kết thúc" cho người thắng (phát hiện qua E2E disconnect).
    const resultStatus = view.gameStatus ?? finalState?.status
    /**
     * Dùng CHUNG `describeResult` với dialog trong ván: một nguồn copy cho
     * "Bạn thắng/Bạn thua/Hòa" + lý do. Trước đây trang tự dựng câu
     * "Đen thắng."/"Trắng thắng." nên người thua không biết mình thua.
     */
    const resultCopy =
      resultStatus === 'black_win' || resultStatus === 'white_win' ||
      resultStatus === 'draw' || resultStatus === 'abandoned'
        ? describeResult(
            resultStatus,
            viewerColor,
            view.room.ruleSet === 'vn',
            finalState?.moves.length ?? 0,
            // Lý do thật từ DB: thắng do đối thủ rời ván KHÔNG được nói
            // "5 quân liên tiếp" (F-18 AC1: lý do gồm cả "đối thủ bỏ").
            finished?.endReason ?? null,
          )
        : null
    /**
     * Đấu loạt Bo3/Bo5:
     *  - giữa loạt (`series.complete === false`): kết quả ván vừa xong + tỉ số,
     *    nút "Ván tiếp theo" tạo ván kế tiếp (cùng loạt, đổi bên);
     *  - hết loạt: kết quả LOẠT (`describeSeriesOutcome`) + kết quả ván cuối,
     *    nút "Đấu lại" mở loạt mới.
     * `null` với ván đơn / ván AI ⇒ giữ nguyên hành vi cũ.
     */
    const series = view.series
    const seriesOutcome = series === null ? null : describeSeriesOutcome(series, viewerColor)
    const midSeries = series !== null && !series.complete

    let nextStep: string
    if (midSeries) {
      nextStep = isParticipant
        ? 'Bấm “Ván tiếp theo” để chơi ván kế tiếp.'
        : 'Bạn có thể xem lại từng nước hoặc chờ ván tiếp theo.'
    } else if (seriesOutcome !== null) {
      nextStep = isParticipant
        ? 'Bấm “Đấu lại” để chơi loạt mới ngay, hoặc xem lại từng nước.'
        : 'Bạn có thể xem lại từng nước hoặc tạo phòng mới.'
    } else {
      nextStep = isParticipant
        ? 'Bấm “Đấu lại” để chơi ván mới ngay, hoặc xem lại từng nước.'
        : 'Bạn có thể xem lại từng nước hoặc tạo phòng mới.'
    }
    const gameResultText = resultCopy === null
      ? 'Ván này đã kết thúc.'
      : `${resultCopy.title} — ${resultCopy.reason}.`
    let bannerText: string
    if (midSeries && series !== null) {
      bannerText = `${gameResultText} ${seriesContinueLine(series, viewerColor)} ${nextStep}`
    } else if (seriesOutcome !== null) {
      bannerText = `${seriesOutcome.title}. Ván cuối: ${gameResultText} ${nextStep}`
    } else {
      bannerText = `${gameResultText} ${nextStep}`
    }
    // Chia sẻ link xem lại ván (chỉ chứa mã phòng, không UUID), nói theo góc
    // nhìn người xem: người thắng mới được nói "Mình vừa thắng".
    const replayShareUrl = `${shareOrigin}/replay/${view.room.code}`
    const shareText = seriesOutcome === null
      ? resultShareText(resultCopy)
      : `${seriesOutcome.title}. ${resultShareText(resultCopy)}`
    return (
      <main style={mainStyle}>
        <div style={cardStyle}>
          <Banner text={bannerText} />
          {isParticipant ? (
            <RematchButton code={view.room.code} ai={isAiGame} nextGame={midSeries} />
          ) : null}
          <RewardedHint code={view.room.code} />
          <Board
            state={finalState}
            interactive={false}
            highlight={highlight}
            // Không để `Board` tự suy: bàn replay của ván thắng do đối thủ rời
            // vẫn mang `status='playing'` ⇒ nó sẽ đọc "Đến lượt X" ngay dưới
            // banner kết quả (xem `resultAnnouncement`).
            announcement={resultAnnouncement(resultCopy)}
            label={`Bàn cuối phòng ${view.room.code}`}
          />
          <ShareResultButton
            url={replayShareUrl}
            text={shareText}
          />
          <Link
            href={`/replay/${view.room.code}`}
            style={linkStyle}
          >
            Xem lại ván này →
          </Link>
          <Link href="/new-room" style={linkStyle}>
            Tạo phòng mới →
          </Link>
        </div>
      </main>
    )
  }

  // waiting | playing — playing render LiveRoom (4-3), waiting vẫn board tĩnh.
  const isPlaying = view.kind === 'playing'
  const isCorrespondence = view.room.mode === 'correspondence'

  // Màu của người xem lấy từ DB theo cookie đã verify ở trên; khán giả ⇒ null.
  let playerColor: 'black' | 'white' | null = null
  let lastMoveAtMs: number | null = null

  // Phòng chờ HOẶC ván đã có 1 slot trống ⇒ tự nhận ghế (mọi chế độ).
  //
  // ── Luôn hỏi (sửa 2026-12-15) ──────────────────────────────────────────────
  // Bản cũ chỉ gọi khi `waiting` hoặc người xem là khán giả. Người ĐÃ ngồi ghế
  // nhận `{openSlot: false}` giả ⇒ trang không biết ván còn trống người, nên
  // không hiện link mời đúng lúc họ cần nhất (đang ngồi một mình chờ đối thủ).
  // `seatAvailability` là SELECT-only, rẻ; dùng chung một kết quả cho cả nút tự
  // nhận ghế lẫn link mời để hai thứ không nói khác nhau.
  //
  // Ba SELECT độc lập (sau khi đã có room.id) — chạy song song thay vì cộng dồn
  // 2–3 roundtrip trên đường SSR chính của ván.
  const db = getDb()
  const [game, lastMove, seat] = await Promise.all([
    isPlaying && viewerId !== null
      ? findGamePlayers(db, view.room.id)
      : Promise.resolve(null),
    isPlaying && isCorrespondence
      ? findLastMoveAtMs(db, view.room.id)
      : Promise.resolve(null),
    seatAvailability(db, view.room.code, viewerId),
  ])
  if (game !== null) {
    if (game.black === viewerId) playerColor = 'black'
    else if (game.white === viewerId) playerColor = 'white'
  }
  if (isPlaying && isCorrespondence) lastMoveAtMs = lastMove
  const inviteUrl = `${shareOrigin}/r/${view.room.code}`
  // Chưa có ván ⇒ chờ người. Có ván mà thiếu ghế ⇒ người tạo đã vào bàn và vẫn
  // đang chờ đối thủ (ván realtime được tạo ngay khi họ mở link).
  const showInvite = view.kind === 'waiting' || seat.openSlot
  return (
    <main style={mainStyle}>
      <div style={cardStyle}>
        <header style={{ display: 'grid', gap: 4 }}>
          <h1 style={{ margin: 0, font: '700 22px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            Phòng {view.room.code}
          </h1>
          <p style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.5 system-ui, sans-serif' }}>
            {settingsLine(view.room)}
          </p>
        </header>

        <p
          role="status"
          style={{
            margin: 0,
            padding: '10px 12px',
            borderRadius: 8,
            background: isPlaying ? '#eef4ef' : '#fff8e6',
            color: isPlaying ? '#1b2a22' : '#5a430c',
            font: '500 14px/1.5 system-ui, sans-serif',
          }}
        >
          {seatStatusLine({
            isPlaying,
            isCorrespondence,
            playerColor,
            openSlot: seat.openSlot,
          })}
        </p>

        {/*
          Link mời phải hiện NGAY khi còn ghế trống — kể cả khi người xem đã
          ngồi ghế (ván realtime có 1 người). Đây là đường phân phối duy nhất
          của sản phẩm; trước 2026-12-15 nó biến mất đúng lúc cần nhất.
        */}
        {showInvite ? <ShareLink url={inviteUrl} /> : null}

        {isPlaying ? (
          isCorrespondence ? (
            <CorrespondenceRoom
              code={view.room.code}
              initialState={view.state}
              playerColor={playerColor}
              lastMoveAtMs={lastMoveAtMs}
            />
          ) : (
            <LiveRoom
              code={view.room.code}
              initialState={view.state}
              playerColor={playerColor}
              reuseQuickPlaySocket={reuseQuickPlaySocket}
              initialIsAi={view.isAi}
              initialTurnRemainingMs={view.turnRemainingMs}
              initialSeries={view.series}
            />
          )
        ) : (
          <Board
            state={undefined}
            interactive={false}
            label={`Bàn phòng ${view.room.code}`}
          />
        )}

        {/* Tự nhận ghế cho CẢ 2 chế độ: room waiting hoặc ván còn 1 slot.
            Creator vào link trước ⇒ tự chiếm slot Đen; bạn vào sau ⇒ slot Trắng. */}
        {seat.canSeat ? <RoomSeat code={view.room.code} active /> : null}

        {/*
          Người mở link mời thường CHƯA từng chơi: họ không biết phải chạm hai
          lần mới đặt được quân, và sẽ tưởng bàn bị treo. Nhắc ngay dưới bàn —
          đúng chỗ mắt đang nhìn — thay vì bắt họ đi tìm trang hướng dẫn.
        */}
        {isPlaying && !isCorrespondence ? (
          <>
            <p style={{ margin: 0, color: '#5c6b61', font: '400 13px/1.5 system-ui, sans-serif' }}>
              {PLACEMENT_HINT}
            </p>
            {/*
              Link tách khỏi câu: nằm giữa câu thì hộp chạm chỉ cao 17px, ngón
              tay bấm trượt (đo thật 2026-12-15). Đứng riêng dòng ⇒ đủ 44px.
            */}
            <Link href="/how-to-play" style={linkStyle}>
              Cách chơi →
            </Link>
          </>
        ) : null}
      </div>
    </main>
  )
}

function Banner({ text }: { text: string }) {
  return <p role="alert" style={bannerStyle}>{text}</p>
}
