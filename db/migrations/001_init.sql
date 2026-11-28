-- ============================================================================
-- CaroDuo — 001_init: 6 bảng nghiệp vụ
--
-- ⚠️ KHÔNG dùng IF NOT EXISTS. Migration runner đã chống chạy lại bằng bảng
--    schema_migrations. IF NOT EXISTS chỉ che giấu lỗi thật (ví dụ bảng đã
--    tồn tại do một lần chạy dở dang trước đó).
--
-- Mọi ràng buộc đặt ở DB, không ở app: DB là nơi duy nhất không thể bị bypass.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- players — người chơi ẩn danh (UUID trong cookie httpOnly ký HMAC)
-- ---------------------------------------------------------------------------
CREATE TABLE players (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  -- NFR-S6: "xóa dữ liệu của tôi trong 24h" → anonymize thay vì xóa cứng,
  -- để lịch sử ván đấu (và leaderboard của đối thủ) không bị phá.
  deleted_at   timestamptz
);

-- ---------------------------------------------------------------------------
-- rooms — phòng chơi (riêng tư có mã, hoặc random matchmaking)
-- ---------------------------------------------------------------------------
CREATE TABLE rooms (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Mã 6 SỐ theo PRD F-04. KHÔNG dùng char(6): char nhận cả chữ cái ('ABC123')
  -- và đệm khoảng trắng ('ABC' = 'ABC   '). Đã kiểm chứng bằng thực nghiệm.
  code         text NOT NULL CHECK (code ~ '^[0-9]{6}$'),
  mode         text NOT NULL CHECK (mode IN ('realtime', 'correspondence')),
  -- Trục A: bộ luật
  rule_set     text NOT NULL DEFAULT 'vn'
                 CHECK (rule_set IN ('vn', 'freestyle', 'standard', 'renju')),
  -- Trục B: giao thức khai cuộc
  opening_rule text NOT NULL DEFAULT 'none'
                 CHECK (opening_rule IN ('none', 'swap2')),
  board_size   smallint NOT NULL DEFAULT 15 CHECK (board_size IN (15, 19)),
  status       text NOT NULL DEFAULT 'waiting'
                 CHECK (status IN ('waiting', 'playing', 'finished', 'expired')),
  created_by   uuid REFERENCES players(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL DEFAULT now() + interval '30 minutes'
);

-- ---------------------------------------------------------------------------
-- games — một ván đấu đã/đang diễn ra
--
-- ⚠️ KHÔNG có cột `winner`. Người thắng suy ra từ `status` ('black_win' /
--    'white_win') + `black_player` / `white_player`.
--    Lý do: `winner uuid REFERENCES players ON DELETE SET NULL` xung đột với
--    ràng buộc "thắng phải có winner" → xóa player hoặc fail CHECK hoặc fail FK
--    → NFR-S6 không thực hiện được. Đã kiểm chứng cả 3 phương án.
-- ---------------------------------------------------------------------------
CREATE TABLE games (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id         uuid REFERENCES rooms(id) ON DELETE SET NULL,
  black_player    uuid REFERENCES players(id) ON DELETE SET NULL,
  white_player    uuid REFERENCES players(id) ON DELETE SET NULL,
  rule_set        text NOT NULL
                    CHECK (rule_set IN ('vn', 'freestyle', 'standard', 'renju')),
  -- Architecture quên cột này ở `games` → ván Renju+Swap2 replay sai.
  opening_rule    text NOT NULL DEFAULT 'none'
                    CHECK (opening_rule IN ('none', 'swap2')),
  board_size      smallint NOT NULL CHECK (board_size IN (15, 19)),
  -- Lịch sử nước đi dạng chuỗi, ví dụ 'H8J8K9'. Append-only — xem trigger ở 003.
  move_log        text NOT NULL DEFAULT '',
  -- 19x19 = 361 nước tối đa. smallint (max 32767) là đủ và tiết kiệm.
  move_count      smallint NOT NULL DEFAULT 0 CHECK (move_count BETWEEN 0 AND 361),
  status          text NOT NULL DEFAULT 'playing'
                    CHECK (status IN ('playing', 'black_win', 'white_win', 'draw', 'abandoned')),
  end_reason      text CHECK (end_reason IS NULL
                    OR end_reason IN ('five', 'draw', 'timeout', 'disconnect')),
  started_at      timestamptz NOT NULL DEFAULT now(),
  ended_at        timestamptz,
  disconnected_at timestamptz,
  -- Bất biến thời gian: ván đang chơi thì chưa có ended_at; ván kết thúc có
  -- tỉ số thì phải có ended_at. 'abandoned' được tự do — job dọn dẹp có thể
  -- đánh dấu mà không biết chính xác thời điểm kết thúc.
  CONSTRAINT games_status_time_consistent CHECK (
    (status = 'playing' AND ended_at IS NULL)
    OR (status IN ('black_win', 'white_win', 'draw') AND ended_at IS NOT NULL)
    OR (status = 'abandoned')
  )
);

-- ---------------------------------------------------------------------------
-- leaderboard_weekly — bảng xếp hạng theo tuần (moat duy nhất ở v1)
-- ---------------------------------------------------------------------------
CREATE TABLE leaderboard_weekly (
  week_start date NOT NULL,
  player_id  uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  wins       int NOT NULL DEFAULT 0 CHECK (wins >= 0),
  games      int NOT NULL DEFAULT 0 CHECK (games >= 0),
  PRIMARY KEY (week_start, player_id),
  -- Không thể thắng nhiều hơn số ván đã chơi.
  CONSTRAINT lb_wins_le_games CHECK (wins <= games)
);

-- ---------------------------------------------------------------------------
-- wcm_daily — đếm Weekly Completed Matches theo ngày (north-star metric)
-- ---------------------------------------------------------------------------
CREATE TABLE wcm_daily (
  day     date PRIMARY KEY,
  matches int NOT NULL DEFAULT 0 CHECK (matches >= 0)
);

-- ---------------------------------------------------------------------------
-- consents — đồng ý điều khoản / xác nhận tuổi (COPPA/GDPR-K)
-- ---------------------------------------------------------------------------
CREATE TABLE consents (
  player_id   uuid PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  is_minor    boolean,
  accepted_at timestamptz NOT NULL DEFAULT now()
);
