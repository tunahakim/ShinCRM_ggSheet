# Dựng lại giao diện Sidebar

Kế hoạch thay lớp vẽ của Sidebar bằng giao diện mới, dựng và duyệt riêng trước rồi mới nối vào động cơ cũ. Thuộc Todo mục 4.

## 1. Bối cảnh và quyết định đã chốt

- Chủ dự án (2026-12-10): giao diện các màn Cài đặt vừa làm ở phiên `[Đang xử lý] 2026.11.17 Refactor giao diện Sidebar/` thiếu đồng nhất, có màn sai hành vi; V12 không nghiệm thu. Công sức chỉ lỗi từng chỗ quá lớn.
- Chủ dự án (2026-12-10): giữ phần lõi và các hành động đã có, chỉ dựng lại giao diện rồi gắn vào động cơ cũ. Giao diện mới dựng trong một thư mục riêng, chỉ có giao diện, không xử lý gì khác; duyệt xong mới đưa vào ShinCRM.
- Nguyên nhân giao diện cũ lệch (đã phân tích với chủ dự án):
  - bộ component tự viết mới có "viên gạch", chưa có mẫu trang;
  - mỗi màn làm ở một phiên, không có hình mẫu chung;
  - bố cục quyết trong code, đến cuối mới xem bằng mắt;
  - Sidebar trong khung của Google nên AI không đọc được trang để tự kiểm.
- Kế hoạch này bịt đúng các nguyên nhân đó: mẫu trang trước màn, chủ dự án duyệt hình trước khi nối, và trang thử AI đọc được cấu trúc để tự kiểm.

## 2. Phạm vi (đo trên code ngày 2026-12-10)

| Nhóm | Cỡ | Số phận |
|---|---|---|
| Động cơ: `client/ram/`, `client/schema/`, `client/link/`, `client/save/`, `client/util/` | khoảng 3.700 dòng | Giữ nguyên |
| Bảng `ACTIONS` (44 hành động, `client/ui/actions.html` và các tệp khai hành động) | | Giữ nguyên: hành động nhận `{ pick, value }`, không chạm DOM |
| Phần điều phối FBM phía trình duyệt (`client/sync/fbmSync.html`, `fbmSyncActions.html`, `fbmSyncMachine.html`...) | | Giữ, chỉ thay ba mối nối ở mục 4 |
| Bộ máy vẽ tự viết `client/ui/` (bộ vẽ, catalog, component, ô chọn, popup, menu, hộp thoại, thu gọn) | khoảng 4.200 dòng | Bỏ, thay bằng thư viện component |
| Các màn `client/screen/`, CSS `client/style/`, `client/sync/` kể cả `sync/screens/` (phần vẽ dựng lại, phần điều phối giữ) | khoảng 4.400 dòng | Dựng lại phần vẽ |
| Bảng khai màn `client/schema/screens/`, `schema/status/`, `schema/sync/` | khoảng 470 dòng | Dùng lại nội dung (nhãn, nhóm trường), đổi hình nếu cần |
| Test dính lớp vẽ | 60/247 tệp | Viết lại hoặc bỏ ở chặng 4 |
| Toàn bộ GAS | | Không đụng, trừ hàm dò xuất dữ liệu mẫu (chặng 2) và chỗ nhét gói giao diện vào khung Sidebar (chặng 4) |

## 3. Luật của thư mục giao diện thử

1. Thư mục `3_ShinCRM_UI/` trong repo, branch riêng tách từ `main`. Không để ngoài repo.
2. Dùng đúng công nghệ sẽ dùng thật (chốt ở chặng 1). Giao diện được duyệt là code sẽ đưa vào, không vẽ lại lần hai.
3. Chỉ giao diện: không gọi GAS, không gọi Extension, không chứa luật nghiệp vụ. Bấm nút chỉ đổi trạng thái giả tại chỗ và ghi ra tên hành động cùng `{ pick, value }` sẽ gửi, để chủ dự án thấy nút nào gọi gì.
4. Dữ liệu mẫu đúng hình dạng thật, xuất từ Sheet DEV: `Schema`, bảng khai Cài đặt (`settingsScreenSpec`), `SIDEBAR_SERVER_DATA`, vài khách, vài giao dịch, gói trạng thái FBM. Không bịa dữ liệu. Không lấy dữ liệu khách thật.
5. Mỗi màn có đủ trạng thái: trống, đang tải, bận (khóa nút), lỗi ô, lỗi chung, hộp hỏi chưa lưu, đổi thẻ, mở menu, thông báo ở dòng đáy. Có công tắc trên trang thử để bật từng trạng thái.
6. Khung đúng bề rộng Sidebar thật (300px) và đúng ba vùng header, body, footer.
7. Màn chỉ được ghép từ mẫu trang đã duyệt (mục 6 chặng 2). Cần một kiểu trình bày chưa có thì thêm vào mẫu trang và trình duyệt, không tự chế trong màn.
8. Quy tắc của `AGENTS.md` vẫn áp: tên tiếng Anh, chú thích tiếng Việt có dấu, không lỗi im lặng, một việc một công cụ. Chỗ vênh với quy tắc hiện có ghi ở mục 7.

## 4. Mối nối với động cơ cũ (hợp đồng, làm ở chặng 4)

- Vào: giao diện chỉ đọc kho, gồm RAM (`Store`), ngăn xếp màn (`screenState`: `record`, `draft`, `errors`, `ui`), thông báo (`notices`), dải bận, `SIDEBAR_SERVER_DATA`. Kho phải phát tín hiệu "đã đổi" để giao diện tự vẽ lại; thay cho 23 dòng đang gọi vẽ tay (`settingsScreenRender`, `renderScreen`, `renderRegionElement`, `renderTarget`, `renderNodeSet`).
- Ra: bấm nút gọi `ACTIONS[tên]({ pick, value })`; chữ gõ ghi vào bản nháp qua đúng cổng `screenState` mà bộ nghe chung `client/save/formCollect.html` đang dùng.
- Ba chỗ của phần FBM phải làm lại khi nối:
  - ô mật khẩu FBM (`client/sync/fbmSync.html` dòng 107–175, 374–383, 968): trạng thái "dùng mật khẩu đã lưu / đang gõ mới" đang quyết bằng cách đọc và sửa thẳng ô. Giữ luật an toàn (mật khẩu không vào kho), dựng thành một component riêng tự giữ chữ và chỉ trao chữ lúc bấm Lưu/Thử;
  - `fbmSyncDraw` (dòng 322–330) vẽ thẳng vào `sidebar-body`: thay bằng tín hiệu "status đổi";
  - dòng 21 hỏi trang có phần tử `fbm-sync-module-title` để biết màn đã vẽ: thay bằng hỏi kho.
- Hành vi đang nằm trong lớp vẽ cũ phải dựng lại có chủ đích, mỗi mục một dòng trong danh sách hành vi: cổng chưa lưu (`ui/unsavedChanges.html`), khóa nút khi bận, đặt con trỏ sau hành động, giữ con trỏ khi vẽ lại lúc đang gõ (hiện nhờ `vendor/idiomorph`), phím tắt ô chọn và ô tìm khách, ô tự điền tô vàng, thông báo và hộp thoại.

## 5. Danh sách màn

| Màn | Nguồn hiện tại |
|---|---|
| Khung: header (thanh công cụ, ô tìm khách), dải tiến độ, dòng thông tin, footer thông báo | `ui/screenBuild.html`, `ui/search.html`, `ui/progress.html`, `ui/statusStrip.html`, `ui/notices.html` |
| Màn xem khách (màn mặc định) kèm nhãn đồng bộ | `screen/viewScreen.html`, `screen/viewSyncInfo.html` |
| Form thêm, sửa, ghi chú (khách và giao dịch) | `screen/formScreen.html`, `screen/formSyncInfo.html` |
| Màn trạng thái | `screen/statusScreen.html` |
| Cài đặt: danh mục trang, trang sửa, kiểu cột, cấp sắp xếp, ngầm định | `screen/settingsScreen*.html` |
| FBM: khung, Chạy, Tài khoản, Kết quả, Cài đặt phiên, xung đột | `sync/fbmSyncShell.html`, `sync/fbmSync*Screen.html`, `sync/fbmSyncConfigCards.html`, `sync/fbmSyncConfigEditor.html` |
| Lớp đè: hộp thoại, hộp chưa lưu, quyết định bản ghi, lỗi hành động | `ui/dialog.html`, `ui/unsavedChanges.html`, `ui/recordDecision.html`, `ui/actionError.html` |

## 6. Các chặng

Mỗi chặng xong thì tick và commit. Chặng nào cần chủ dự án duyệt thì dừng ở đó.

### Chặng 0 — Mô tả các màn hiện có

- [x] 0a Đọc code cũ, mô tả hết các màn trong `2026.12.11 Mô tả các màn Sidebar.md`: mục đích, cách mở và đóng, bố cục, nút và hành động, trạng thái đặc biệt, ý nghĩa của các trường đặc biệt (trường thường chỉ liệt kê gọn). Kèm các điểm lạ thấy khi đọc.
- [ ] 0b Dừng để chủ dự án đánh giá tổng thể (chủ dự án chốt 2026-12-11). Thảo luận thiết kế mới chỉ bắt đầu sau lượt đánh giá này; danh sách hành vi chi tiết và các lỗi giao diện đã ghi ở Todo mục 4 gộp vào sau khi có kết luận.

### Chặng 1 — Chọn công nghệ bằng số đo

- [ ] 1a Dựng khung `3_ShinCRM_UI/` với ứng viên chính: Preact cộng một bộ component, đóng gói thành một tệp HTML (Vite cộng plugin gói một tệp). Ghi cỡ gói.
- [ ] 1b Đo trên GAS DEV: nhét gói rỗng có vài component vào khung Sidebar, đo thời gian mở Sidebar so với bản hiện tại (khung hiện khoảng 540 nghìn ký tự). Ghi số đo vào tệp này.
- [ ] 1c Trình chủ dự án: số đo, ưu nhược của từng bộ component, đề xuất. Chủ dự án chốt công nghệ.

### Chặng 2 — Dữ liệu mẫu, mẫu trang, màn đầu tiên

- [ ] 2a Hàm dò DEV xuất bản chụp dữ liệu mẫu (mục 3 luật 4) ra tệp JSON trong `3_ShinCRM_UI/`. Thêm vào `DEV_RUNNER_ALLOWED` và bảng `2026.11.01 Hàm dò DEV.md`.
- [ ] 2b Mẫu trang: khung ba vùng; trang danh mục; trang sửa có các mục; form; thẻ thông tin; lớp đè. Mỗi mẫu quy định tiêu đề, khoảng cách, chỗ đặt nút chính, cách hiện lỗi và hướng dẫn (ⓘ).
- [ ] 2c Trang tổng hợp mọi component và mẫu trang để so bằng mắt.
- [ ] 2d Dựng màn Cài đặt đủ các trang và trạng thái từ mẫu trang.
- [ ] 2e AI tự kiểm trên trang thử: đọc cấu trúc trang, đo độ lệch giữa các trang, đi hết danh sách hành vi của màn.
- [ ] 2f Chủ dự án duyệt mẫu trang và màn Cài đặt. Mẫu trang đã duyệt là khuôn cho mọi màn sau.

### Chặng 3 — Các màn còn lại

- [ ] 3a Khung và màn xem khách.
- [ ] 3b Form thêm, sửa, ghi chú.
- [ ] 3c Màn trạng thái và các lớp đè.
- [ ] 3d Các màn FBM, kể cả ô mật khẩu (mục 4).
- [ ] 3e Mỗi màn: AI tự kiểm như 2e rồi chủ dự án duyệt.

### Chặng 4 — Nối vào động cơ

- [ ] 4a Viết hợp đồng nối (mục 4) vào tài liệu 04, thay phần bộ máy vẽ cũ. Trình chủ dự án trước khi code.
- [ ] 4b Kho phát tín hiệu "đã đổi"; giao diện gọi `ACTIONS` và cổng bản nháp. Bỏ các chỗ gọi vẽ tay.
- [ ] 4c Thay ba mối nối FBM (mục 4).
- [ ] 4d Khung Sidebar GAS nhét gói giao diện mới; gỡ lớp vẽ cũ (`client/ui/` phần vẽ, `client/screen/`, `client/style/`, phần vẽ `client/sync/`, `vendor/idiomorph`) trong cùng nhóm thay đổi, không để hai hệ vẽ chạy chung.
- [ ] 4e Test: viết lại hoặc bỏ 60 tệp test dính lớp vẽ; thêm test cho mối nối (tín hiệu đổi, gọi hành động, ô mật khẩu không vào kho). `node tests/run.js` đạt.
- [ ] 4f Cập nhật `Cây thư mục code.md`, tài liệu 04, tệp quy tắc `UI và Schema.md`.

### Chặng 5 — Nghiệm thu trên Sheet DEV

- [ ] 5a `node tests/gas.js <hàm> --push`, AI đi hết danh sách hành vi trên Sheet DEV.
- [ ] 5b Chủ dự án nghiệm thu trên Sheet DEV.

## 7. Điểm cần chủ dự án quyết trước khi vào chặng tương ứng

- Chặng 1: chọn công nghệ và bộ component theo số đo.
- Chặng 1: thêm bước đóng gói (cần Node và `npm`) vào cách đẩy code; `node tests/gas.js --push` phải tự đóng gói trước khi đẩy.
- Chặng 4: `AGENTS.md` mục 7 quy định tệp phía trình duyệt là `.html` bọc `<script>`. Mã nguồn giao diện mới sẽ là tệp `.jsx` hoặc `.js` trong `3_ShinCRM_UI/`, chỉ tệp đóng gói đưa lên GAS là `.html`. Cần sửa quy tắc này và `tests/cases/fileSize.js` cho thư mục mới.
- Cách xem trang thử: mở trên máy qua khung xem của ứng dụng Claude, hoặc AI gửi bản đóng gói một tệp để chủ dự án xem trên điện thoại.

## 8. Rủi ro

- Gói thư viện làm Sidebar mở chậm: chặn ở chặng 1 bằng số đo trước khi vẽ màn nào.
- Dữ liệu mẫu lệch hình dạng thật: chặn bằng xuất từ Sheet DEV (2a); trước chặng 4 xuất lại một lần.
- Sót hành vi khi bỏ lớp vẽ cũ: chặn bằng danh sách hành vi duyệt ở chặng 0 và đi lại ở 2e, 3e, 5a.
- Duyệt đẹp trên trang thử nhưng sai trên Sheet: khung 300px ngay từ đầu; nghiệm thu cuối vẫn trên Sheet DEV.
