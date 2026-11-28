# Bước 9: Backup + Monitoring

## Mục Tiêu

Bật backup tự động + alert khi DB down/quota gần đầy. Đây là an toàn dài hạn – lỡ tay xoá hoặc DB chết, có thể restore. Cuối stage, tổng kết phiên + đề xuất next step.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC bật backup tự động trước khi go production.
- 🛑 Verify restore work – backup tồn tại không đảm bảo restore được.
- 📂 Set alert quota/cost để không bị bill shock.

## Trình Tự Hành Động

### 1. Bật backup (mode supabase)

Free tier: backup tự động daily 7 ngày.
Pro tier: PITR (Point-in-Time Recovery) 7 ngày, có thể restore tới giây.
Dashboard → Database → Backups → confirm scheduled backups enabled.

### 2. Bật backup (mode neon)

Neon có Branch + History (PITR) tới 7 ngày (free) / 30 ngày (paid).
Tạo branch backup: `neon branches create --name backup-$(date +%Y%m%d)` qua CLI.
Dashboard → Branches → confirm history retention.

### 3. Bật backup (mode firebase)

Firestore có scheduled export sang Cloud Storage.
Console → Firestore → Backups → Schedule daily export.
Hoặc qua gcloud: `gcloud firestore backups schedules create --database=...`.

### 4. Bật backup (mode turso)

Turso tự động backup daily, retention 24h (free) / 7 ngày (paid).
Manual dump: `turso db shell <db> .dump > backup.sql`.
Restore: `turso db shell <new-db> < backup.sql`.

### 5. Setup alert

Supabase: Settings → Notifications → bật alert cho DB unreachable, quota >= 80%, error rate spike.
Neon: Settings → Notifications → email alert.
Firebase: Cloud Monitoring → Alert policy cho Firestore reads/writes/storage.
Turso: dùng healthcheck endpoint, monitor qua UptimeRobot/BetterStack.

### 6. Test restore

Mode supabase/neon: tạo test row → wait 24h → restore từ backup hôm trước → confirm row biến mất.
Mode firebase: export → import sang DB test → verify.
Mode turso: dump → restore vào DB mới → verify schema + data.
Ghi kết quả vào security.md hoặc tạo `backup-runbook.md`.

### 7. Tổng kết phiên

Show user tóm tắt: provider, schema entities, migration status, RLS, backup, monitoring.
4 file artifact ở `{output_folder}/database/<project>/`.
Đề xuất commit milestone: `git tag db-v1` + push.

### 8. Đề xuất next step

Nếu chưa có auth → gọi `vibekit-tich-hop-auth` (mode tương ứng provider: supabase-auth nếu Supabase, firebase-auth nếu Firebase, clerk/next-auth nếu Neon/Turso).
Nếu chưa deploy → gọi `vibekit-trien-khai-len-mang` (đảm bảo env vars DB đã khai trên platform).
Nếu phát sinh lỗi DB sau này → gọi `vibekit-go-roi`.

## Cập Nhật Frontmatter Artifact

- Cập nhật `security.md` section 'Backup & Monitoring': backup schedule, retention, alert config, restore test result.

## Tiêu Chí Hoàn Tất Bước

- [ ] Backup tự động đã bật + verify schedule.
- [ ] Alert đã config.
- [ ] Restore test ít nhất 1 lần thành công.
- [ ] Tổng kết + next step đã trao đổi với user.

<!-- vbk-wm: 717a6f0475080977 · 1ca474fc -->
