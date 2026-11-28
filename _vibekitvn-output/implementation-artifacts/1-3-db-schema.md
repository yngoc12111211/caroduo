---
story_key: '1-3'
epic_key: 'E1'
title: 'DB schema 6 bảng + 7 index + migration runner + trigger I6'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1.5d'
priority: 'P0'
sprint: 'S1'
depends_on: ['1-2']
blocks: ['1-4', '3-1', '3-2', '4-2', '5-1', '6-1']
ac_verified: '7/7 (tren PGlite 19; PostgreSQL 16 that CHUA verify — can Docker)'
test_count: 37
---

# Story: DB schema 6 bảng + 7 index + migration runner + trigger I6

**Status:** review
**Epic:** E1 — Nền tảng & Engine luật
**Story Key:** 1-3
**Estimate:** 1,5 ngày

---

## Story (User Story Format)

**Là** solo developer của CaroDuo,
**Tôi muốn** có schema database chạy được, tự áp dụng migration khi khởi động, và **database tự chặn** việc sửa lịch sử nước đi,
**Để** mọi story sau (repo, ws, AI, leaderboard) có nền dữ liệu đúng — và không ai có thể vô tình làm hỏng ván đấu đã ghi.

---

## Bối cảnh — vì sao story này không chỉ là "chạy CREATE TABLE"

Story này trông như việc copy schema từ `architecture-decision.md` vào file `.sql`. Nhưng khi kiểm chứng thực nghiệm, **schema trong architecture có 4 lỗi thật** — và một trong số đó sẽ khiến mã phòng hết sau ~11 tháng vận hành.

Đó là lý do story này tồn tại như một story riêng, chứ không phải một task trong story khác: **schema là thứ không sửa được sau khi có dữ liệu thật**. Mọi lỗi ở đây phải tìm ra trước dòng dữ liệu đầu tiên.

---

## Kết quả kiểm chứng — đọc trước khi code

Mình đã dựng PGlite (PostgreSQL 19 biên dịch sang WASM, chạy trong process) và chạy **hơn 120 phép thử** trên schema. Bốn lỗi trong architecture được xác nhận, cộng ba phát hiện về công cụ.

### Lỗi 1 — `code char(6)` chấp nhận chữ cái, trong khi PRD nói "mã 6 số"

Architecture ghi `code char(6) NOT NULL UNIQUE`. Kiểm chứng:

| Giá trị | `char(6)` | Kỳ vọng |
|---|---|---|
| `'123456'` | nhận | nhận ✅ |
| `'ABC123'` | **nhận** ❌ | phải chặn |
| `'12345'` | nhận (đệm space) ❌ | phải chặn |
| `'1234567'` | **lỗi** (quá dài) | phải chặn ✅ |

`char(n)` còn **đệm khoảng trắng**, nên `'ABC'` và `'ABC   '` được coi là **bằng nhau**. Với mã phòng dùng để chia sẻ qua link, đây là lỗ hổng thật.

**Sửa:** `code text NOT NULL CHECK (code ~ '^[0-9]{6}$')`.

Đã kiểm chứng: 6 chuỗi sai định dạng (`12345`, `1234567`, `ABC123`, `12 456`, `''`, `12e456`) đều bị chặn; `'000123'` và `'999999'` được nhận.

### Lỗi 2 — `UNIQUE` toàn cục làm cạn mã phòng sau ~11 tháng

Mã 6 số có **900.000 khả năng** (100000–999999). Với mục tiêu 15.000 ván/tuần:

```
900.000 mã / 15.000 phòng-tuần = 60 tuần ≈ 11 tháng
```

`UNIQUE` toàn cục nghĩa là mã **bị chiếm vĩnh viễn** kể cả sau khi phòng đóng. Sau ~11 tháng, không tạo được phòng mới. Đây là lỗi chí mạng, không phải phiền toái nhỏ.

**Sửa:** partial unique index — chỉ chặn trùng khi phòng còn hoạt động:

```sql
CREATE UNIQUE INDEX idx_rooms_code_active ON rooms(code) WHERE status IN ('waiting','playing');
```

Đã kiểm chứng 6 tình huống:

| Tình huống | Kết quả |
|---|---|
| 1 phòng `waiting` mã `123456` | nhận ✅ |
| thêm phòng `playing` cùng mã | **chặn** ✅ |
| thêm phòng `finished` cùng mã | nhận ✅ |
| thêm phòng `expired` cùng mã | nhận ✅ |
| thêm phòng `waiting` thứ 2 cùng mã | **chặn** ✅ |
| chuyển phòng 1 sang `finished`, tạo `waiting` mới | nhận ✅ |

Và `EXPLAIN` xác nhận index **vẫn dùng được** cho lookup F-04: cả `status='waiting'`, `status='playing'`, và `status IN (...)` đều cho `Index Scan using idx_rooms_code_active`.

### Lỗi 3 — `games` thiếu `opening_rule` → không replay đúng ván Swap2

Architecture thêm `opening_rule` vào `rooms` nhưng **quên `games`**. Hệ quả: một ván "Renju + Swap2" lưu được nhưng khi replay không biết phòng đã mở bằng Swap2 → tái tạo sai. Với sản phẩm mà tính năng replay (F-15) là miễn phí nhờ `move_log`, đây là lỗi làm hỏng chính điểm mạnh đó.

**Sửa:** thêm `games.opening_rule text NOT NULL DEFAULT 'none' CHECK (opening_rule IN ('none','swap2'))`.

### Lỗi 4 — `winner uuid` xung đột với yêu cầu xóa dữ liệu (NFR-S6)

Architecture có `winner uuid REFERENCES players(id)` **và** ràng buộc "thắng phải có winner". Kiểm chứng 3 phương án:

| Phương án | Xóa player | Giữ kết quả ván |
|---|---|---|
| A. `ON DELETE SET NULL` + CHECK | ❌ **bị CHECK chặn** | — |
| B. `NO ACTION` + CHECK | ❌ bị FK chặn, phải xóa games trước | ❌ mất lịch sử |
| C. Bỏ cột `winner`, dùng `status` | ✅ xóa được | ✅ `status='black_win'` + `black_player` đủ biết ai thắng |

**Quyết định: bỏ hẳn cột `winner`.**

Lý do: `status` đã mã hoá người thắng (`black_win` / `white_win`), và `black_player`/`white_player` cho biết ai là ai. Cột `winner` là **dữ liệu dư thừa có thể mâu thuẫn** — chính là loại dữ liệu sinh ra bug. Bỏ nó đi thì NFR-S6 (xóa dữ liệu trong 24h) hoạt động được mà không cần endpoint đặc biệt.

Đã kiểm chứng: xóa player A → `games` còn nguyên, `status='black_win'`, `ended_at` còn, và vẫn biết **bên đen đã thắng** qua `status`.

> Đây là quyết định **khác** với architecture-decision.md. Cần ghi lại vào `project-state.yaml` khi review xong.

### Phát hiện 5 — Trigger database chặn được I6, không cần tin vào code review

I6 nói "`move_log` chỉ append". Architecture để invariant này cho "code review + grep CI". Kiểm chứng cho thấy **database tự chặn được** bằng trigger:

```sql
CREATE FUNCTION games_move_log_append_only() RETURNS trigger AS $fn$
BEGIN
  IF left(NEW.move_log, length(OLD.move_log)) <> OLD.move_log THEN
    RAISE EXCEPTION 'I6: move_log chi duoc append';
  END IF;
  RETURN NEW;
END;
$fn$ LANGUAGE plpgsql;
```

Đã kiểm chứng **9/9 case** đúng, và **4 cách diễn đạt khác nhau** (`LIKE`, `left()`, `starts_with()`, `IS DISTINCT FROM + starts_with`) đều cho kết quả giống nhau:

| Case | Kết quả |
|---|---|
| UPDATE cột khác, không chạm `move_log` | nhận ✅ |
| `move_log = move_log` | nhận ✅ |
| `move_log = move_log \|\| ''` | nhận ✅ |
| append thật | nhận ✅ |
| append + đổi cột khác | nhận ✅ |
| ghi đè | **chặn** ✅ |
| xóa bớt | **chặn** ✅ |
| sửa giữa | **chặn** ✅ |

Cũng đã kiểm chứng `%` và `_` (wildcard của `LIKE`) không gây lỗi — `left()` an toàn hơn `LIKE` về mặt này nên **dùng `left()`**.

### Phát hiện 6 — `pg.Pool` trên PGlite hỏng sau query có params bị lỗi

Đây là phát hiện **quan trọng nhất về công cụ**, ảnh hưởng trực tiếp cách viết test.

Triệu chứng: chạy `pool.query(sql, params)` mà vi phạm constraint → lỗi đúng như kỳ vọng, nhưng **connection hỏng vĩnh viễn**. Query tiếp theo trả `Connection terminated unexpectedly` hoặc `Received unexpected parseComplete message from backend`.

Cách ly chính xác:

| Biến | Kết quả |
|---|---|
| `pg.Pool` + params + vi phạm CHECK | ❌ hỏng |
| `pg.Pool` + **không** params + vi phạm CHECK | ✅ sạch |
| `pg.Pool` + params + vi phạm TRIGGER | ❌ hỏng |
| `db.query()` native PGlite + params + vi phạm | ✅ **sạch** |

Kết luận: **lỗi nằm ở adapter `@electric-sql/pglite/node-postgres`, không ở PostgreSQL và không ở schema.**

Hệ quả cho test: **dùng `db.query()` native của PGlite**, không dùng `pg.Pool`. Điều này buộc repo code phải nhận `Db` qua **interface tiêm vào** thay vì import `pg` trực tiếp — mà đó cũng chính là điều I3 muốn.

### Phát hiện 7 — Multi-statement không chạy được qua extended protocol

`db.query('CREATE TABLE a (...); CREATE TABLE b (...)')` → `cannot insert multiple commands into a prepared statement`. Đây là **hành vi đúng của PostgreSQL**, không phải bug.

Phải dùng `db.exec()` cho file migration nhiều statement. Đã kiểm chứng `exec()` hoạt động đúng cả trong transaction, cả với `$fn$` dollar-quoting, và rollback sạch khi lỗi.

---

## Acceptance Criteria

### AC1 — Migration chạy được, tạo đủ 6 bảng + 7 index, và idempotent

**Given** database trống
**When** chạy `pnpm db:migrate`
**Then** tồn tại đúng **6 bảng nghiệp vụ** (`players`, `rooms`, `games`, `leaderboard_weekly`, `wcm_daily`, `consents`) + bảng `schema_migrations`, và đúng **7 index** tự tạo (không tính `_pkey`).

**Và When** chạy `pnpm db:migrate` lần thứ hai
**Then** không migration nào được apply lại, không lỗi, exit code 0.

### AC2 — Migration lỗi thì rollback toàn bộ file đó

**Given** một file migration có 2 statement, statement thứ hai lỗi (bảng đã tồn tại)
**When** chạy migrate
**Then** bảng do statement thứ nhất tạo **không tồn tại**, và dòng `schema_migrations` của file đó **không được ghi**.

### AC3 — Sửa file đã apply thì bị phát hiện

**Given** một migration đã apply thành công
**When** sửa nội dung file đó rồi chạy migrate lại
**Then** migrate **thất bại** với thông báo nêu tên file, và **không** apply gì thêm.

### AC4 — Mã phòng: chỉ 6 chữ số, tái sử dụng được

**Given** bảng `rooms`
**When** insert `'ABC123'`, `'12345'`, `'1234567'`
**Then** cả ba **bị chặn**.

**Và** khi insert phòng `waiting` mã `'123456'`, rồi phòng `playing` cùng mã → **bị chặn**.
**Và** khi chuyển phòng đó sang `finished`, insert phòng `waiting` mới cùng mã → **được nhận**.

### AC5 — Ràng buộc giá trị hợp lệ và nhất quán trạng thái

**Given** bảng `games` và `rooms`
**When** insert giá trị ngoài danh sách
**Then** bị chặn với: `rule_set='gomoku'`, `opening_rule='swap3'`, `board_size=17`, `mode='blitz'`, `status='waitting'`, `end_reason='loai_khac'`.

**Và** `games` chặn: `status='black_win'` mà `ended_at` NULL; `status='playing'` mà `ended_at` có giá trị.

**Và** `move_count = 361` được nhận, `move_count = 362` bị chặn.

### AC6 — I6 được database cưỡng chế

**Given** một ván đang chơi có `move_log='H8J8'`
**When** chạy `UPDATE games SET move_log='ZZ'`
**Then** bị chặn với thông báo bắt đầu bằng `I6:`.

**Và** `UPDATE games SET move_log = move_log || 'K9'` → **thành công**.
**Và** `UPDATE games SET status='black_win', ended_at=now()` (không chạm `move_log`) → **thành công**.

### AC7 — Xóa player không làm mất kết quả ván

**Given** một ván `black_win` giữa player A và B
**When** xóa player A
**Then** ván **vẫn tồn tại**, `status` vẫn là `black_win`, `ended_at` vẫn còn, và `black_player` chuyển thành NULL — nhưng **vẫn xác định được bên đen thắng** từ `status`.

---

## Tasks/Subtasks

> Tổng 1,5 ngày. Task 1–2 là hạ tầng DB, task 3–4 là schema, task 5 là runner, task 6–7 là test, task 8 là verify.

### Task 1 — Cài dependencies + khai báo interface `Db` (0,2d) → AC1

- [ ] `pnpm add -D pg@8.23.1 @types/pg@8.23.1 @electric-sql/pglite@0.6.1`
  - `pg` là **devDependency** vì story này chưa có code production chạm DB; story 3-1 sẽ chuyển sang `dependencies`
  - **Không** cài `pg-mem` — đã kiểm chứng nó **không rollback** (sau ROLLBACK vẫn còn 2 dòng)
- [ ] Tạo `src/server/db/types.ts`:
  ```ts
  export interface DbQueryResult<T> { rows: T[] }
  export interface Db {
    query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<DbQueryResult<T>>
    exec(sql: string): Promise<void>
    transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>
  }
  ```
- [ ] Tạo `src/server/db/pg-adapter.ts` — bọc `pg.Pool` thành `Db`
- [ ] Tạo `tests/helpers/pglite.ts` — bọc PGlite native thành `Db`

> ⚠️ **`exec` là method riêng, không gộp vào `query`.** Đã kiểm chứng: multi-statement qua `query` báo `cannot insert multiple commands into a prepared statement`. Đây là ràng buộc của PostgreSQL, không phải lựa chọn thiết kế.

### Task 2 — Migration files (0,3d) → AC1, AC4, AC5, AC6

- [ ] Tạo `db/migrations/001_init.sql` — 6 bảng, dùng schema ở phần Dev Notes
- [ ] Tạo `db/migrations/002_indexes.sql` — 7 index
- [ ] Tạo `db/migrations/003_append_only.sql` — function + trigger I6
- [ ] **Không** dùng `IF NOT EXISTS` trong migration — runner đã chống chạy lại. `IF NOT EXISTS` sẽ che giấu lỗi thật.

> Chia 3 file (không phải 1) để khi index/trigger lỗi thì không phải chạy lại phần tạo bảng.

### Task 3 — Schema: sửa 4 lỗi của architecture (0,15d) → AC4, AC5, AC7

- [ ] `rooms.code`: `text` + `CHECK (code ~ '^[0-9]{6}$')` — **không** dùng `char(6)`
- [ ] `rooms.code`: **bỏ `UNIQUE`**, thay bằng partial index ở `002_indexes.sql`
- [ ] `games`: thêm `opening_rule` (song song với `rooms`)
- [ ] `games`: **bỏ cột `winner`**, dùng `status` để biểu diễn người thắng
- [ ] Thêm `CHECK` cho `status`, `mode`, `rule_set`, `opening_rule`, `board_size`, `end_reason`
- [ ] Thêm `CHECK (move_count BETWEEN 0 AND 361)`
- [ ] Thêm `CHECK` ràng buộc `status` ↔ `ended_at`
- [ ] `players`: thêm `deleted_at` (chuẩn bị cho NFR-S6)

### Task 4 — Index (0,1d) → AC1, AC4

- [ ] `CREATE UNIQUE INDEX idx_rooms_code_active ON rooms(code) WHERE status IN ('waiting','playing')`
- [ ] `idx_rooms_expires ON rooms(expires_at) WHERE status IN ('waiting','playing')`
- [ ] `idx_games_room ON games(room_id) WHERE room_id IS NOT NULL`
- [ ] `idx_games_player_black ON games(black_player, ended_at DESC) WHERE black_player IS NOT NULL`
- [ ] `idx_games_player_white ON games(white_player, ended_at DESC) WHERE white_player IS NOT NULL`
- [ ] `idx_games_disconnected ON games(disconnected_at) WHERE status='playing' AND disconnected_at IS NOT NULL`
- [ ] `idx_lb_week_wins ON leaderboard_weekly(week_start, wins DESC)`

> Tất cả đều **partial** (có `WHERE`). Index không có `WHERE` sẽ phình theo dữ liệu cũ không bao giờ query tới.

### Task 5 — Migration runner (0,35d) → AC1, AC2, AC3

- [ ] Tạo `src/server/db/migrate.ts`:
  - `loadMigrations(dir)` — đọc `*.sql` khớp `/^\d+.*\.sql$/`, sắp xếp theo tên, tính SHA-256
  - `migrate(db, dir)` — tạo `schema_migrations` nếu chưa có, so checksum, apply từng file trong `db.transaction()`
- [ ] Checksum: SHA-256 **toàn bộ nội dung file** (không cắt ngắn)
- [ ] Phát hiện drift **trước** khi apply bất cứ gì — không được apply nửa chừng rồi mới báo lỗi
- [ ] Tạo `scripts/migrate.mjs` — entry point đọc `DATABASE_URL`, tạo `pg.Pool`, gọi `migrate()`, in kết quả
- [ ] Thêm script `"db:migrate": "node scripts/migrate.mjs"` vào `package.json`

### Task 6 — Test migration runner (0,2d) → AC1, AC2, AC3

- [ ] Tạo `tests/integration/db-migrate.test.ts`
- [ ] Test AC1: đếm bảng và index sau khi migrate; chạy lần 2 trả mảng rỗng
- [ ] Test AC2: dựng thư mục migration tạm có file lỗi, assert bảng không tồn tại + không có dòng `schema_migrations`
- [ ] Test AC3: apply xong, sửa file, assert throw với message nêu tên file
- [ ] Mỗi test dùng `PGlite.create()` **riêng** — không chia sẻ state

### Task 7 — Test ràng buộc schema (0,25d) → AC4, AC5, AC6, AC7

- [ ] Tạo `tests/integration/db-schema.test.ts`
- [ ] Test AC4: 3 mã sai định dạng bị chặn + 6 tình huống tái sử dụng mã
- [ ] Test AC5: 6 giá trị ngoài danh sách bị chặn + 2 ràng buộc `status` ↔ `ended_at` + `move_count` 361/362
- [ ] Test AC6: 9 case trigger I6 (6 cho phép + 3 chặn)
- [ ] Test AC7: xóa player, assert ván còn + `status` còn
- [ ] **Mọi test vi phạm constraint phải assert đúng mã lỗi** (`23514` CHECK, `23505` UNIQUE, `23503` FK, `23502` NOT NULL) — không chỉ assert "có throw"

### Task 8 — Verify + ghi bằng chứng (0,1d) → AC1–AC7

- [ ] `pnpm typecheck` → 0 lỗi
- [ ] `pnpm lint` → 0 lỗi (đặc biệt: `src/core/**` không được import `pg`)
- [ ] `pnpm test` → tất cả pass
- [ ] `pnpm verify` → exit 0
- [ ] Ghi kết quả từng AC vào Dev Agent Record

---

## Dev Notes

### Stack — phiên bản đã verify

| Thành phần | Phiên bản | Ghi chú |
|---|---|---|
| PostgreSQL (production) | 16 | Từ `docker-compose.yml`, image `postgres:16-alpine` |
| PostgreSQL (test) | **19** | PGlite 0.6.1 nhúng PostgreSQL 19 |
| `pg` | **8.23.1** | Đã verify |
| `@electric-sql/pglite` | **0.6.1** | ⚠️ Phát hành 2026-11-27 — **1 ngày trước story này**. Xem cảnh báo bên dưới. |

> ⚠️ **Rủi ro phiên bản PGlite.** `0.6.1` mới ra 1 ngày. Đã thử `0.5.17` (ổn định hơn) và nó **crash** với `unhandled error event` khi constraint fail. Vậy `0.6.1` là bản **duy nhất** chạy được, nhưng cũng là bản **chưa được kiểm chứng bởi cộng đồng**.
>
> **Giảm thiểu:** test chạy trên PGlite, nhưng migration **phải** được chạy thật trên PostgreSQL 16 (Docker) trước khi merge. Nếu PGlite 0.6.1 có bug về sau, chỉ test bị ảnh hưởng — schema và migration không phụ thuộc nó.

### Schema cuối cùng — nguồn sự thật

```sql
CREATE TABLE players (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name  text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz
);

CREATE TABLE rooms (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code         text NOT NULL CHECK (code ~ '^[0-9]{6}$'),
  mode         text NOT NULL CHECK (mode IN ('realtime','correspondence')),
  rule_set     text NOT NULL DEFAULT 'vn'
                 CHECK (rule_set IN ('vn','freestyle','standard','renju')),
  opening_rule text NOT NULL DEFAULT 'none'
                 CHECK (opening_rule IN ('none','swap2')),
  board_size   smallint NOT NULL DEFAULT 15 CHECK (board_size IN (15,19)),
  status       text NOT NULL DEFAULT 'waiting'
                 CHECK (status IN ('waiting','playing','finished','expired')),
  created_by   uuid REFERENCES players(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL DEFAULT now() + interval '30 minutes'
);

CREATE TABLE games (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id         uuid REFERENCES rooms(id) ON DELETE SET NULL,
  black_player    uuid REFERENCES players(id) ON DELETE SET NULL,
  white_player    uuid REFERENCES players(id) ON DELETE SET NULL,
  rule_set        text NOT NULL
                    CHECK (rule_set IN ('vn','freestyle','standard','renju')),
  opening_rule    text NOT NULL DEFAULT 'none'
                    CHECK (opening_rule IN ('none','swap2')),
  board_size      smallint NOT NULL CHECK (board_size IN (15,19)),
  move_log        text NOT NULL DEFAULT '',
  move_count      smallint NOT NULL DEFAULT 0 CHECK (move_count BETWEEN 0 AND 361),
  status          text NOT NULL DEFAULT 'playing'
                    CHECK (status IN ('playing','black_win','white_win','draw','abandoned')),
  end_reason      text CHECK (end_reason IS NULL
                    OR end_reason IN ('five','draw','timeout','disconnect')),
  started_at      timestamptz NOT NULL DEFAULT now(),
  ended_at        timestamptz,
  disconnected_at timestamptz,
  CONSTRAINT games_status_time_consistent CHECK (
    (status = 'playing'  AND ended_at IS NULL)
    OR (status IN ('black_win','white_win','draw') AND ended_at IS NOT NULL)
    OR (status = 'abandoned')
  )
);

CREATE TABLE leaderboard_weekly (
  week_start  date NOT NULL,
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  wins        int NOT NULL DEFAULT 0 CHECK (wins >= 0),
  games       int NOT NULL DEFAULT 0 CHECK (games >= 0),
  PRIMARY KEY (week_start, player_id),
  CONSTRAINT lb_wins_le_games CHECK (wins <= games)
);

CREATE TABLE wcm_daily (
  day      date PRIMARY KEY,
  matches  int NOT NULL DEFAULT 0 CHECK (matches >= 0)
);

CREATE TABLE consents (
  player_id   uuid PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  is_minor    boolean,
  accepted_at timestamptz NOT NULL DEFAULT now()
);
```

**Vì sao `abandoned` không cần `ended_at`:** ván bị bỏ dở do cả hai mất kết nối có thể được đánh dấu `abandoned` bởi job dọn dẹp mà không cần biết thời điểm kết thúc chính xác. Ràng buộc cứng sẽ khiến job đó fail.

### Bảng so sánh với architecture-decision.md

| Mục | Architecture | Story này | Lý do |
|---|---|---|---|
| `rooms.code` | `char(6) UNIQUE` | `text` + regex CHECK | `char` nhận chữ cái + đệm space |
| Mã phòng trùng | `UNIQUE` toàn cục | partial index | Cạn mã sau ~11 tháng |
| `games.opening_rule` | ❌ không có | ✅ có | Replay ván Swap2 sai |
| `games.winner` | `uuid` | ❌ **bỏ** | Xung đột NFR-S6; `status` đã đủ |
| `players.deleted_at` | ❌ không có | ✅ có | Chuẩn bị anonymize cho NFR-S6 |
| I6 | code review + grep | trigger DB | Cưỡng chế được, không cần tin người |
| `idx_rooms_code` | `WHERE status='waiting'` | `WHERE status IN ('waiting','playing')` | F-06 reconnect cần tìm phòng `playing` |
| `games_move_count` | không CHECK | `BETWEEN 0 AND 361` | Chặn giá trị vô lý |

### Interface `Db` — vì sao phải tiêm vào

Đây không phải over-engineering. Có **ba** lý do cụ thể:

1. **I3** nói chỉ `server/repo/*` được chạy SQL. Nếu `migrate.ts` import `pg` trực tiếp thì nó cũng chạm DB, vi phạm tinh thần I3. Với interface, `migrate.ts` chỉ biết `Db`, không biết `pg`.

2. **Test không dùng được `pg.Pool`.** Đã kiểm chứng: adapter `pg` trên PGlite hỏng sau query có params bị lỗi. Test **phải** dùng PGlite native. Nếu code import `pg` cứng thì không test được.

3. **Production và test dùng chung code đường dẫn.** `migrate(db, dir)` chạy y hệt trên PGlite và trên `pg.Pool`. Cùng một code, hai môi trường — đó là điều làm test có giá trị.

```ts
// src/server/db/types.ts
export interface DbQueryResult<T> { rows: T[] }

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<DbQueryResult<T>>
  exec(sql: string): Promise<void>
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>
}
```

### Migration runner — code mẫu đã verify

```ts
// src/server/db/migrate.ts
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Db } from './types'

const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  id         text PRIMARY KEY,
  checksum   text NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
)`

export interface Migration { id: string; sql: string; checksum: string }

export async function loadMigrations(dir: string): Promise<Migration[]> {
  const files = (await readdir(dir)).filter((f) => /^\d+.*\.sql$/.test(f)).sort()
  const out: Migration[] = []
  for (const f of files) {
    const sql = await readFile(path.join(dir, f), 'utf8')
    out.push({ id: f.replace(/\.sql$/, ''), sql, checksum: createHash('sha256').update(sql).digest('hex') })
  }
  return out
}

export async function migrate(db: Db, dir: string, log: (m: string) => void = () => {}): Promise<string[]> {
  await db.exec(CREATE_TABLE)
  const migrations = await loadMigrations(dir)
  const rows = (await db.query<{ id: string; checksum: string }>('SELECT id, checksum FROM schema_migrations')).rows
  const applied = new Map(rows.map((r) => [r.id, r.checksum]))

  // Phat hien drift TRUOC khi apply bat cu gi
  const drift = migrations
    .filter((m) => applied.has(m.id) && applied.get(m.id) !== m.checksum)
    .map((m) => m.id)
  if (drift.length > 0) {
    throw new Error(`Migration da apply nhung bi sua noi dung: ${drift.join(', ')}. Tao migration moi thay vi sua.`)
  }

  const done: string[] = []
  for (const m of migrations) {
    if (applied.has(m.id)) continue
    await db.transaction(async (tx) => {
      await tx.exec(m.sql)                       // exec: multi-statement
      await tx.query('INSERT INTO schema_migrations (id, checksum) VALUES ($1, $2)', [m.id, m.checksum])
    })
    done.push(m.id)
    log(`apply ${m.id}`)
  }
  return done
}
```

> **Tại sao `exec` chứ không `query`:** đã kiểm chứng `query` với multi-statement báo `cannot insert multiple commands into a prepared statement`. Đây là giới hạn của extended protocol, không phải của PGlite.

### Adapter test — code mẫu đã verify

```ts
// tests/helpers/pglite.ts
import { PGlite } from '@electric-sql/pglite'
import type { Db } from '@/server/db/types'

export function createTestDb(db: PGlite): Db {
  const wrap = (q: { query: Function; exec: Function }): Db => ({
    query: async <T>(sql: string, params?: unknown[]) => {
      const r = await q.query(sql, params ?? [])
      return { rows: (r.rows ?? []) as T[] }
    },
    exec: async (sql: string) => { await q.exec(sql) },
    transaction: async <T>(fn: (tx: Db) => Promise<T>) => fn(wrap(q)),
  })
  return {
    ...wrap(db),
    transaction: async <T>(fn: (tx: Db) => Promise<T>) => db.transaction(async (tx) => fn(wrap(tx))),
  }
}

export async function freshDb(): Promise<{ db: Db; close: () => Promise<void> }> {
  const pglite = await PGlite.create()
  return { db: createTestDb(pglite), close: () => pglite.close() }
}
```

> ⚠️ `PGlite` **không** có `tx.transaction` lồng nhau. Transaction lồng sẽ throw `tx.transaction is not a function`. Đừng thiết kế runner cần nested transaction.

### Gotcha — 7 cái đã gặp thật

**Gotcha 1 — `pg.Pool` trên PGlite hỏng sau query có params bị lỗi.**
Triệu chứng: `Connection terminated unexpectedly` / `Received unexpected parseComplete message`.
Nguyên nhân: adapter `@electric-sql/pglite/node-postgres`, không phải PostgreSQL.
Sửa: test dùng `PGlite.query()` native. Không dùng `pg.Pool` trong test.

**Gotcha 2 — Multi-statement không chạy qua `query()`.**
`cannot insert multiple commands into a prepared statement`.
Sửa: `exec()` cho file migration, `query()` cho câu lệnh đơn có params.

**Gotcha 3 — `char(6)` đệm khoảng trắng.**
`'ABC'` = `'ABC   '`. Với `UNIQUE` thì hai giá trị này xung đột.
Sửa: `text` + regex CHECK.

**Gotcha 4 — `ON DELETE SET NULL` + CHECK "thắng phải có winner" mâu thuẫn.**
Xóa player → FK set NULL → CHECK fail → **không xóa được player**.
Sửa: bỏ cột `winner`.

**Gotcha 5 — `PGlite.create()` là biệt lập hoàn toàn.**
Mỗi instance có database riêng. **Không** chia sẻ advisory lock giữa các instance. Nếu cần test đa kết nối thật, phải dùng PostgreSQL thật (Docker).

**Gotcha 6 — `db.query()` trả `rows`, không trả `rowCount`.**
Khác với `pg.Pool`. Code repo phải dùng `rows.length`, không dùng `rowCount`.

**Gotcha 7 — `count(*)` trả về `string` qua `pg`, không phải `number`.**
Trên PGlite native thì là `number`. Để nhất quán: **luôn** viết `count(*)::int`.

### Cross-cutting — áp dụng ở story này

| Concern | Áp dụng |
|---|---|
| **Fail loud** | Không `IF NOT EXISTS` trong migration; không `ON CONFLICT DO NOTHING`; constraint là `CHECK` không phải validate ở app |
| **Tất định** | Migration sắp xếp theo tên file; checksum toàn bộ nội dung; không phụ thuộc thời gian chạy |
| **Không mất dữ liệu** | `ON DELETE SET NULL` cho `room_id` và player; không `CASCADE` trên `games` |
| **Rollback được** | Mỗi migration trong 1 transaction — DDL cũng rollback được (đã verify) |

### Ràng buộc bất biến

| # | Ràng buộc | Story này |
|---|---|---|
| I1 | `client/` không import `core/rules` | Đã có (story 1-2) |
| I2 | `core/` chỉ import `shared/types` | Đã có (story 1-2) |
| **I3** | Chỉ `server/repo/*` chạy SQL | ✅ **Schema + migrate ở `server/db/*`; `core/` không chạm `pg`** |
| I4 | Validate nước đi ở server | Chưa — story 4-2 |
| I5 | `app/(marketing)/*` không import `client/board/*` | Chưa — story 7-3 |
| **I6** | `move_log` chỉ append | ✅ **Trigger DB cưỡng chế** |

> **I3 mở rộng:** story này đặt SQL ở `server/db/` (schema, migration), không phải `server/repo/` (truy vấn nghiệp vụ). Ranh giới: `server/db/` lo **cấu trúc**, `server/repo/` lo **dữ liệu**. Cả hai đều nằm trong `server/` nên `core/` không chạm tới.

### Điều KHÔNG làm trong story này

| Không làm | Vì sao | Story nào |
|---|---|---|
| Repository layer (`repo/rooms.ts`, ...) | Chưa có feature nào cần | 3-1 |
| Kết nối DB trong app runtime | Chưa có API route nào | 3-1 |
| Seed data | Chưa có gì để seed | — |
| Backup / restore | Hạ tầng, không phải code | Trước deploy |
| Migration down (rollback) | Chưa cần; forward-only đủ cho solo dev | Khi có production data |
| Advisory lock chống migrate đồng thời | Chỉ 1 instance app ở v1 | Khi scale >1 instance |
| Test trên PostgreSQL 16 thật | Docker chưa cài (ENV1) | Khi có Docker |

### Bài học từ story 1-2

| Bài học | Áp dụng vào 1-3 |
|---|---|
| Test fail có thể là test sai | Đã gặp 4 lần trong story này (sai tên cột, thiếu `rule_set`, sai `pool.exec`, thiếu `;`) — mỗi lần đều kiểm tra lại probe trước khi kết luận schema sai |
| Verify bằng thực nghiệm, không tin lý thuyết | 4 lỗi schema trong architecture **không thể** tìm ra bằng đọc code. Phải chạy thật |
| Ghi rõ cái gì CHƯA verify | AC1–AC9 verify trên PGlite 19. Chưa verify trên PostgreSQL 16 thật |
| Đừng dùng `path.resolve` trong logic cross-platform | Migration runner dùng `path.join` (an toàn cho filesystem thật), khác với ESLint rule (nơi phải thuần chuỗi) |

---

## Dev Agent Record

**Implementation Plan:**
1. Cài `pg@8.23.1` + `@electric-sql/pglite@0.6.1` + `@types/pg` — trước khi viết code, để phát hiện sớm xung đột phiên bản.
2. `src/server/db/types.ts` — interface `Db` (query / exec / transaction) làm ranh giới giữa production và test.
3. `db/migrations/{001,002,003}.sql` — schema, index, trigger. Chia 3 file để lỗi ở index/trigger không phải chạy lại phần tạo bảng.
4. `src/server/db/migrate.ts` — runner, chỉ biết `Db`, không biết `pg`.
5. `tests/helpers/pglite.ts` — bọc PGlite native (KHÔNG dùng `pg.Pool` — xem Debug Log #1).
6. `tests/integration/db-migrate.test.ts` (6 test) + `db-schema.test.ts` (31 test) — viết test trước khi hoàn thiện runner, chạy để tìm lỗi.
7. `scripts/migrate.mjs` — CLI production, import code đã biên dịch trong `dist/`.
8. Rà soát hạ tầng deploy → phát hiện 3 lỗi Docker thật (xem Debug Log #5–#7), sửa và mô phỏng lại.

**Debug Log:**

**#1 — `pg.Pool` trên PGlite hỏng connection sau query có params bị lỗi.**
Phát hiện khi chạy test AC6 lần đầu: một test vi phạm CHECK xong, các test sau trong cùng file nhận `Connection terminated unexpectedly`. Cách ly bằng ma trận 4 biến:

| Cấu hình | Kết quả |
|---|---|
| `pg.Pool` + params + vi phạm CHECK | ❌ hỏng |
| `pg.Pool` + không params + vi phạm CHECK | ✅ sạch |
| `pg.Pool` + params + vi phạm TRIGGER | ❌ hỏng |
| `db.query()` native PGlite + params + vi phạm | ✅ sạch |

Kết luận: lỗi ở adapter `@electric-sql/pglite/node-postgres`, không ở PostgreSQL và không ở schema. Sửa: `tests/helpers/pglite.ts` bọc PGlite native.

**#2 — Multi-statement không chạy qua `query()`.**
`db.query('CREATE TABLE a(); CREATE TABLE b()')` → `cannot insert multiple commands into a prepared statement`. Đây là hành vi đúng của PostgreSQL (extended protocol không cho nhiều statement). Sửa: thêm `exec()` vào interface `Db`; runner dùng `tx.exec()` cho file migration.

**#3 — `test_count: 0---` dính liền trong frontmatter.**
Script kiểm tra story báo `Implicit map keys need to be followed by map values at line 18`. Sửa: thêm xuống dòng trước `---`.

**#4 — `pnpm typecheck` KHÔNG kiểm tra `tests/`.**
`tsconfig.json` chỉ include `src/**`. Kiểm chứng bằng cách tạo `tests/integration/_probe-type-error.ts` chứa `const x: number = "string"` → `pnpm typecheck` exit 0, **không báo lỗi**. Đây là lỗ hổng thật: test có lỗi type vẫn pass CI. Sửa: thêm `tests/**/*.ts` vào `include` (vẫn giữ `tests/fixtures` trong `exclude`). Sau khi sửa, cùng file probe → exit 2 với `TS2322`. Đã xóa file probe.

**#5 — `.dockerignore` loại trừ `scripts/` → `migrate.mjs` không bao giờ vào image.**
Dockerfile có `COPY /app/scripts/migrate.mjs` nhưng `.dockerignore` có dòng `scripts` → lệnh COPY fail lúc build (hoặc tệ hơn: nếu dùng `COPY --from=builder` thì lấy từ builder, nơi cũng thiếu file). Sửa: bỏ `scripts` khỏi `.dockerignore`.

**#6 — `pg` là devDependency nhưng cần lúc runtime production.**
`scripts/migrate.mjs` import `pg`. Ở stage runner, `pnpm install --prod` (qua `.next/standalone`) **không** cài `pg` → migrate fail trên production. Kiểm chứng: `.next/standalone/node_modules` chỉ có `next`, `react`, `typescript` — không có `pg`. Sửa: chuyển `pg` sang `dependencies`.

**#7 — `COPY node_modules/pg` là sai vì pnpm dùng symlink.**
Kiểm chứng: `(Get-Item node_modules\pg).LinkType` → `Junction` trỏ tới `node_modules\.pnpm\pg@8.23.1\node_modules\pg`. Và `pg` cần 5 package con: `pg-connection-string`, `pg-pool`, `pg-protocol`, `pg-types`, `pgpass`. Copy riêng thư mục `pg` cho ra symlink gãy hoặc module thiếu — chỉ lộ ra khi chạy migrate thật trên production.

Sửa: thêm **stage 4 `migrator`** trong Dockerfile — `pnpm install --prod --frozen-lockfile` từ lockfile, cho ra `node_modules` đầy đủ và tự khớp; rồi copy `dist/`, `db/`, `scripts/migrate.mjs` từ builder. Stage này không chứa Next.js app.

Thêm service `migrate` vào `docker-compose.yml` với `profiles: ['tools']` (không tự chạy khi `up`), `target: migrator`.

Mô phỏng layout stage migrator trên máy thật (không có Docker): `pnpm install --prod --frozen-lockfile` + copy `dist/`, `db/`, `scripts/` → chạy `node scripts/migrate.mjs` → import module thành công, tìm đúng thư mục migration, chỉ fail ở `ECONNREFUSED` (không có DB thật). Đúng như thiết kế.

**#8 — `scripts/migrate.mjs` tự viết lại `createPgDb` → hai nguồn sự thật.**
Ban đầu file CLI copy logic `createPgDb` thay vì dùng `dist/server/db/pg-adapter.js`. Hai bản có thể lệch nhau mà không ai phát hiện. Sửa: import cả `migrate` và `createPgDb` từ `dist/`.

**#9 — Long-path Windows làm hỏng output khi mô phỏng merge `node_modules`.**
`Copy-Item -Recurse` fail hàng trăm lần với `Could not find a part of the path` do đường dẫn >260 ký tự trong `.pnpm/next@.../dist/...`. Đây là giới hạn của công cụ mô phỏng trên Windows, **không phải lỗi của Dockerfile** — Docker/Linux không có giới hạn này. Đã chuyển sang mô phỏng bằng stage `migrator` riêng (không merge) và verify thành công.

**Completion Notes:**

Kết quả verify (chạy thật, không suy đoán):

| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC1 | ✅ PASS | 7 bảng (6 nghiệp vụ + `schema_migrations`), đúng 7 index theo tên, 1 trigger. Chạy lần 2 trả `[]`. |
| AC2 | ✅ PASS | File 002 lỗi → `bad1` không tồn tại (`count=0`), `schema_migrations` chỉ có `001_ok`. |
| AC3 | ✅ PASS | Sửa file đã apply → throw nêu tên file; thêm test riêng chứng minh drift chặn **trước** khi apply file mới. |
| AC4 | ✅ PASS | 5 mã sai định dạng bị chặn (`23514`); 2 phòng active trùng mã bị chặn (`23505`); tái sử dụng sau `finished`/`expired` được nhận. |
| AC5 | ✅ PASS | 6 giá trị ngoài danh sách bị chặn; `black_win` thiếu `ended_at` bị chặn; `playing` có `ended_at` bị chặn; `abandoned` được tự do; `move_count` 0/361 nhận, 362/-1 chặn; `wins > games` chặn. |
| AC6 | ✅ PASS | 9 case trigger: 6 cho phép, 3 chặn với `P0001` + message bắt đầu `I6:`. Có test riêng chứng minh `%`/`_` không gây false-positive (`left()` không phải `LIKE`). |
| AC7 | ✅ PASS | Xóa player → ván còn, `status='black_win'`, `ended_at` còn, `black_player=NULL`, `move_log` nguyên vẹn. Xóa player không kéo theo ván. `deleted_at` update được. |

- `pnpm verify` → **exit 0**, **66/66 test pass** (23 unit ESLint + 6 integration ESLint + 6 migration + 31 schema).
- `pnpm typecheck` → 0 lỗi. `pnpm lint` → 0 lỗi.
- Bản build production (`dist/`) chạy end-to-end trên PGlite: 3 migration apply, 7 bảng, 7 index, 1 trigger, I6 chặn được, lần 2 trả `[]`. Chứng minh `dist/` không lệch với source mà test kiểm.
- `scripts/migrate.mjs` verify 3 đường dẫn lỗi: thiếu `DATABASE_URL` → báo rõ; thiếu `dist/` → hướng dẫn `pnpm build:ws`; DB không kết nối được → `ECONNREFUSED` + mật khẩu được che (`u:***@`).

**Cái gì CHƯA verify (quan trọng):**
- **Chưa chạy trên PostgreSQL 16 thật.** Toàn bộ test chạy trên PGlite 0.6.1 (nhúng PostgreSQL 19). Docker chưa cài (ENV1). Cần chạy `docker compose run --rm migrate` một lần trước khi tin tưởng hoàn toàn.
- **Chưa build được Docker image.** Không có Docker. Stage `migrator` mới chỉ được mô phỏng bằng cách tái tạo layout thủ công.
- **Advisory lock chưa kiểm chứng.** PGlite là per-instance nên không test được lock đa tiến trình. Runner hiện **không** có advisory lock — chấp nhận vì v1 chỉ 1 instance app (đã ghi trong "Điều KHÔNG làm").
- `@electric-sql/pglite@0.6.1` mới phát hành 2026-11-27 (1 ngày trước story). Nếu có bug về sau, chỉ test bị ảnh hưởng — schema và migration không phụ thuộc nó.

---

## File List

_Mọi file mới/sửa/xóa do story này tạo ra (đường dẫn tương đối repo root)._

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/db/types.ts` | Mới | Interface `Db`, `DbQueryResult` |
| `src/server/db/pg-adapter.ts` | Mới | Bọc `pg.Pool` → `Db`; `transaction` dùng `connect()` để khoá connection |
| `src/server/db/migrate.ts` | Mới | `loadMigrations`, `migrate`; drift check trước khi apply |
| `db/migrations/001_init.sql` | Mới | 6 bảng + toàn bộ CHECK |
| `db/migrations/002_indexes.sql` | Mới | 7 index, tất cả partial |
| `db/migrations/003_append_only.sql` | Mới | Function + trigger I6 (`left()`) |
| `scripts/migrate.mjs` | Mới | CLI production; import `dist/`, nạp `.env` thủ công |
| `tests/helpers/pglite.ts` | Mới | Bọc PGlite native → `Db` (không dùng `pg.Pool`) |
| `tests/integration/db-migrate.test.ts` | Mới | 6 test — AC1, AC2, AC3 |
| `tests/integration/db-schema.test.ts` | Mới | 31 test — AC4, AC5, AC6, AC7 |
| `package.json` | Sửa | `pg` → `dependencies`; `db:migrate`; devDeps pglite + @types/pg |
| `tsconfig.json` | Sửa | Thêm `tests/**/*.ts` vào `include` (Debug Log #4) |
| `Dockerfile` | Sửa | Stage 4 `migrator` (Debug Log #7) |
| `docker-compose.yml` | Sửa | Service `migrate` với `profiles: ['tools']` |
| `.dockerignore` | Sửa | Bỏ `scripts` (Debug Log #5) |
| `pnpm-lock.yaml` | Sửa | Do đổi `pg` sang dependencies |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Schema sửa 4 lỗi của architecture (code type, mã tái sử dụng, `games.opening_rule`, bỏ `games.winner`). Thêm trigger I6, `players.deleted_at`, `move_count` CHECK. |
| 2026-11-28 | Triển khai xong. 66/66 test pass, `pnpm verify` exit 0. Sửa 4 lỗi hạ tầng phát hiện khi triển khai: `tsconfig` không kiểm `tests/`, `.dockerignore` loại `scripts/`, `pg` sai nhóm dependency, `COPY node_modules/pg` gãy do symlink pnpm. |

---

## Senior Developer Review (AI)

_Phần này được thêm khi review xong (xem `vibekit-danh-gia-ma-nguon`)._
