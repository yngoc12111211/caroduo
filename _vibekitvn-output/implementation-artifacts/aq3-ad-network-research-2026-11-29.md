# AQ3 — Research ad network cho người 15–17 tuổi (2026-11-29)

**Kết luận: chưa giải được bằng Google ad network. 7-5 vẫn bị chặn đúng như PRD.**
Research này ghi lại để không phải làm lại; các quyết định dưới đây dựa trên
trang help CHÍNH THỨC của Google, không phải blog.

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
người 15–17" về mặt kỹ thuật ĐÃ CÓ cơ chế (TEEN) — nhưng chỉ trong AdMob SDK,
không áp được cho web tĩnh của CaroDuo.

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

AdSense có GPT `Display a rewarded ad` (Google Ad Manager), nhưng AdSense
publisher thường không có Ad Manager; cần verify account cụ thể.

## Hướng đi khả thi (cần quyết định của chủ sản phẩm)

1. **Chọn network web có rewarded API + SSV** (ví dụ Ad Manager GPT rewarded,
   hoặc network khác hỗ trợ web rewarded + server-side callback). Phải xác nhận
   policy vị thành niên bằng văn bản trước khi code.
2. **Đổi lợi ích**: thay "gợi ý nước đi" bằng "mở khóa trang luật nâng cao" —
   khi đó Offerwall content-gate khớp, nhưng mất AC1 gốc và vẫn không có SSV.
3. **Subscription trước** (Q6): bỏ ads khỏi v1, thu tiền trực tiếp từ nhóm P3
   (Việt kiều sẵn sàng trả) — không cần AQ3. Cần payment provider (phạm vi mới).

Không tự chọn phương án nào trong code. 7-5 giữ `deferred-v1.1`.
