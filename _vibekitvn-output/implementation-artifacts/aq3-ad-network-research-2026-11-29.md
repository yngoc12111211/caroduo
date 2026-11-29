# AQ3 — Research ad network cho người 15–17 tuổi (2026-11-29)

**Cập nhật cuối ngày: ĐÃ TÌM THẤY hướng khả thi — Google Ad Manager rewarded web
+ SSV + TFAT=TEEN. Không còn là "không giải được", nhưng vẫn cần tài khoản GAM
thật để xác nhận fields/ký hiệu SSV trước khi bật ads. 7-5 giữ core + `none`.**

Phần research dưới đây (AdMob/AdSense) vẫn đúng làm lịch sử quyết định.

## CaroDuo là web app ⇒ AdSense, không phải AdMob

AdMob là SDK cho app Android/iOS, yêu cầu link app store để "confirm app to
monetize". CaroDuo là PWA/web chơi qua link — không có app store ⇒ AdMob không
phải là lựa chọn tự nhiên. PRD gốc gọi "AdMob/AdSense" gộp lại; cần tách.

## Phát hiện tích cực: AdMob đã có TFAT=TEEN

Trang [Tag an ad request for age restricted treatment](https://support.google.com/admob/answer/6219315?hl=en)
nêu rõ Tag for age treatment (TFAT):

| Giá trị | Hành vi |
|---|---|
| `CHILD` (1) | tắt personalized ads + remarketing, tắt third-party vendors, không truyền AAID/IDFA |
| `TEEN` (2) | **tắt personalized ads + remarketing**, áp dụng "ad-serving protections for teens" |
| `UNSPECIFIED` (0) | mặc định |

TFAT thay thế TFCD/TFUA (đã deprecated). Nghĩa là rào "ad network duyệt cho
người 15–17" về mặt kỹ thuật ĐÃ CÓ cơ chế (TEEN).

## Google Publisher Policies — COPPA chỉ nhắc < 13

Trang [Google Publisher Policies](https://support.google.com/admob/answer/10502938?hl=en)
mục COPPA chỉ yêu cầu tagchild-directed cho site/app **under 13**; không có
ngưỡng 18. Nói cách khác: chính sách Google CHO PHÉP ads cho general audience
có người 15–17, miễn không nhắm personalized vào < 13. Điều PRD lo (C4/R6)
vẫn đúng ở chỗ: sản phẩm tự nhận diện vị thành niên (`consents.is_minor`)
phải chủ động tắt personalized ads — Google không tự làm cho web.

## AdSense Offerwall KHÔNG khớp F-16 AC1

Hai trang chính thức:

- [About Offerwall messages](https://support.google.com/adsense/answer/13865318?hl=en)
- [Set up a "Rewarded ad" user choice](https://support.google.com/adsense/answer/12726063?hl=en)

Đặc điểm đã xác nhận:

1. Offerwall là **metered content gate**: hiện sau N pageview trong 30 ngày,
   chặn truy cập nội dung cho đến khi xem ad. Dùng cho "xem ad để mở khóa hint
   sau một ván" là SAI mô hình — sẽ chặn người mới vào link (phá viral loop,
   KR2.1 ≥30% ván từ link chia sẻ).
2. "Offerwall implements the rewarded ad format on your behalf, so that **no
   code changes are needed**" ⇒ không có callback trên site để server biết
   reward đã hoàn thành. F-16 AC2/AC3 (nhận lợi ích / bỏ giữa chừng không phạt)
   không implementation được mà không có SSV/callback.
3. Offerwall chỉ render "if a rewarded ad is available... due to insufficient
   demand" ⇒ ngay cả khi bật, không đảm bảo có ad để phục vụ.

## Hướng giải AQ3: Google Ad Manager rewarded **web** (không phải AdMob SDK)

Ba nguồn chính thức xác nhận cái mà research đầu ngày bỏ sót:

1. [Set up & traffic rewarded ads for web](https://support.google.com/admanager/answer/9116812?hl=en):
   - "You can traffic rewarded ads on Google Ad Manager **desktop, mobile, and
     tablet web inventory**" — KHÔNG cần app/store link.
   - "Rewarded ads are eligible for **mobile-optimized pages**" — đúng
     `<meta viewport>` của CaroDuo.
   - GPT events: `rewardedSlotReady` → `rewardedSlotGranted` → `rewardedSlotClosed`;
     publisher tự dựng opt-in screen và tự trả reward (đúng slot UI hiện có).
   - Điều kiện kỹ thuật: tắt "Block non-instream video ads", gọi
     `destroySlots()` sau khi đóng, không request nhiều rewarded slot cùng lúc.
   - Mục **"Validate rewarded web inventory with SSV"**: từ **29/10/2026**,
     Google gửi **GET callback từ server Google tới endpoint của publisher**
     sau khi người xem xong — chính là cái F-16 AC2/AC3 cần (không tin browser).
2. [Policies for ad units that offer rewards](https://support.google.com/admanager/answer/7496282?hl=en):
   - Reward "gợi ý nước đi" là **indirect/non-monetary**, chỉ dùng trong site,
     **non-transferable** ⇒ HỢP LỆ. Không được là tiền/gift card.
   - Phải hiện disclosure rõ hành động + reward TRƯỚC mỗi lần xem; opt-in
     affirmatively; bỏ cuộc không cản trở dùng site; trả reward ngay khi xong.
     → `RewardedHint` hiện tại đã làm đúng các điểm này.
3. [TFAT trên GAM](https://support.google.com/admanager/answer/3671211?hl=en)
   + [GPT privacy sample](https://developers.google.com/publisher-tag/samples/configure-privacy):
   - `googletag.pubads().setPrivacySettings({ tagForAgeTreatment: 2 })` ⇒ TEEN:
     tắt personalized + remarketing, áp ad-serving protections cho 13–17.
   - NFR-C2 (§5.3) được thỏa mãn mà KHÔNG cần tự đoán tuổi: server đọc
     `consents.is_minor` → quyết định `tfat=2` cho ad request; UI vẫn giữ nút,
     quảng cáo vẫn hiển thị nhưng không nhắm cá nhân.

## Rào còn lại trước khi bật production (không tự làm)

- Cần **tài khoản Google Ad Manager** (không phải AdSense) và tạo rewarded web
  ad unit + line item. Một số nguồn community nói "no separate approval
  required" cho reward model, nhưng phải tự xác nhận trong account.
- **SSV web: fields/ký hiệu chưa được công bố đầy đủ** trên help center (một
  thread product expert ghi nhận "callback parameters, signing and retries
  aren't published yet for web"). Phải log callback thật ở môi trường test,
  verify chữ ký theo đúng docs khi có, và làm endpoint **idempotent** (reward
  token hiện tại đã atomic + unique hash ⇒ sẵn sàng).
- Cần bind callback với đúng player: ưu tiên custom param/`user_id` nếu SSV hỗ
  trợ; nếu không, phát `reward_session` ngắn hạn từ `POST /api/ads/reward`
  rồi đối chiếu trong callback. KHÔNG tin `rewardedSlotGranted` ở browser.
- Điền `ADS_PROVIDER=gam` vào cấu hình server (hiện code chỉ nhận `demo`/
  `none`) SAU KHI adapter SSV được implement và test với callback thật.

## Kết luận cho chủ sản phẩm

AQ3 **resolved về mặt thiết kế**: dùng Google Ad Manager rewarded web + SSV,
với TFAT=2 cho nhóm 15–17. Không cần đổi sang subscription, không cần app
store. Việc còn lại là mở tài khoản GAM + xác nhận SSV callback thực tế. Core
7-5 (`ad-rewards-core-2026-11-29.md`) đã sẵn sàng cắm adapter này.
