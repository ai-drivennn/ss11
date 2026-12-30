# Demo Đặt Phòng - Thực hành TDD

Dự án thực hành theo quy trình **TDD (Red → Green → Refactor)** dựa trên starter-kit `demo-dat-phong`.

## Yêu cầu (Spec)
1. **Đặt phòng (`POST /bookings`)**
   - Từ chối (`409`) nếu trùng khung giờ cùng phòng với lịch đang `Đã đặt`.
   - Chấp nhận (`201`) hai lịch liền kề nhau.
   - Từ chối (`400`) nếu giờ kết thúc không sau giờ bắt đầu (`start >= end`).
   - Từ chối (`400`) nếu đặt lịch trong quá khứ so với thời điểm hiện tại (`now()`).
2. **Hủy lịch (`POST /bookings/:id/cancel`)**
   - Chỉ cho phép hủy (`200`) trước giờ bắt đầu ít nhất **30 phút**; sau khi hủy có thể đặt lại khung giờ đó.
   - Từ chối (`400`) nếu còn ít hơn 30 phút trước giờ bắt đầu, giữ nguyên trạng thái `Đã đặt`.
   - Từ chối (`409`) nếu lịch đã ở trạng thái `Đã hủy`.

## Chạy kiểm thử
```bash
npm test
```
