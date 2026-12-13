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
- [x] 0b Đánh giá tổng thể, chốt kiến trúc giao diện mới (6 Mẫu trang chuẩn, 4 nhóm màn, danh sách vai trò dữ liệu, cách bịt 8 điểm lạ và giữ đủ hành vi cũ) và viết checklist chi tiết trước khi code.

### Quyết định thiết kế đã chốt (Chặng 0b)

- **6 Mẫu trang chuẩn (khuôn chung duy nhất, không màn nào được tự chế bố cục):**
  1. **Khung vỏ chuẩn (`AppShell`)**: khung cố định 300px gồm phần đầu (Header 2 mẫu: thanh công cụ màn chính hoặc `[← Quay lại] Tiêu đề [Nút phụ]`), dải tiến trình mảnh + dải chữ trạng thái (bận có khóa / đếm ngược Hoàn tác xóa + nút Hoàn tác / bận nền), thân cuộn dọc độc lập, phần đáy cố định gồm thanh hành động đáy `[Hủy] [Lưu ...]` (tự ẩn khi không dùng) và dòng báo đáy luôn hiện trên mọi màn kể cả FBM, cộng lớp phủ bận (`inert`).
  2. **Trang Xem chi tiết (`DetailPage`)**: dùng cho màn Xem khách (thẻ thông tin khách có nút Sửa đặt ngay trên thẻ, thẻ Ghi chú chữ đỏ cuộn nội bộ tối đa ~10 dòng, thẻ Lịch sử làm việc bộ lọc tiếng Việt và nút Thêm/Sửa/Xóa), và các tab xem chỉ đọc của Kết quả FBM.
  3. **Trang Danh mục (`MenuListPage`)**: dùng cho trang gốc Cài đặt, trang *Ngầm định*, và trang danh mục *Cài đặt phiên FBM* (mỗi dòng gồm tiêu đề, 1–2 dòng tóm tắt, nhãn trạng thái nếu hỏng và mũi tên đi tiếp).
  4. **Trang Biểu mẫu / Sửa (`EditorPage`)**: dùng cho Form Khách, Form Giao dịch, Form Ghi chú, các trang sửa Cài đặt lõi, các trang sửa Cài đặt FBM, màn *Tài khoản FBM*, màn *Giải xung đột*; luôn có thanh hành động chính ở đáy `[Hủy] [Lưu ...]`.
  5. **Trang Trạng thái / Chặn (`StatusPage`)**: dùng cho màn vượt trần ngân sách ô, lỗi khởi động (`bootError`), trạng thái chưa chọn khách và danh sách rỗng; luôn có thông điệp rõ ràng và nút hành động thích hợp (*Thử lại*, *Mở Cài đặt*).
  6. **Lớp đè chuẩn (`OverlayLayer` & `FloatingPopup`)**: hộp thoại quyết định (Chưa lưu, Xung đột, Bận, Xác nhận), hộp danh sách Thông báo, menu thả xuống và gợi ý Combo định vị thông minh không tràn mép 300px.
- **Cấu trúc 4 nhóm màn gọn:**
  - *Màn Xem khách*: thanh công cụ 5 nút gọn (`Tìm khách`, `Nạp lại`, `Đồng bộ FBM`, `Khác [Bám ô / Tự làm mới sheet ! / Cài đặt]`, `Thêm khách`); khối thông tin khách dạng nén không lặp nhãn dài, tên công ty chiếm trọn bề rộng và nút cây bút Sửa đặt góc dưới phải (chỉ hiện khi rê chuột); nút Sửa bị khóa mờ kèm giải thích khi khách đã xóa mềm; thẻ Ghi chú nút cây bút Sửa hiện khi rê chuột; Lịch sử làm việc bỏ khung bọc ngoài, mỗi giao dịch là một khối trắng bo góc riêng (cặp nút `✎` `🗑` nổi góc trên phải khi rê chuột, nội dung dùng `CollapsibleText`); nhãn đồng bộ FBM hiện *"Đang kiểm tra…"* nhẹ nhàng trong lúc chờ; bỏ hẳn màn tạm `loadSummary`; dùng font `Plus Jakarta Sans` làm font mặc định, nhóm thu gọn bấm được trên cả hàng tiêu đề.
  - *3 Form nhập liệu (Khách, Giao dịch, Ghi chú)*: thống nhất thanh đáy `[Hủy] [Lưu ...]`, bỏ nút ✓ lặp ở góc trên; mở form Ghi chú lồng từ form Giao dịch đi qua ngăn xếp không bị chặn nhầm; lỗi kiểm tra khi lưu tô đỏ ô + chữ lỗi dưới ô + tự đưa con trỏ về ô sai đầu + băng tóm tắt đầu form (bỏ hộp thoại che màn hình).
  - *Cài đặt lõi*: giữ vẽ động từ GAS, Việt hóa toàn bộ mã thô (`Tăng dần (A → Z)` / `Giảm dần (Z → A)`, `Cố định` / `Theo giao dịch gần nhất`, `Hôm nay` / `Bây giờ`, nhãn tiếng Việt cho kiểu dữ liệu & mức log), đánh dấu `* Bắt buộc` ở trang *Khi kéo từ FBM*, đổi sheet ở Sắp xếp chung tự xóa cột cũ.
  - *Đồng bộ FBM*: Header giữ đúng 1 nút Quay lại + Tiêu đề + **1 Công tắc tổng duy nhất** (khóa khi chưa nhận trạng thái GAS); ngay dưới là **4 tab ngang cố định** `Chạy | Kết quả | Tài khoản | Cài đặt`; tab *Cài đặt* dùng chung mẫu *Trang danh mục → Trang sửa* giống Cài đặt lõi; cho phép sửa sẵn ô con khi công tắc cha tắt (ô dịu màu + dòng nhắc *"Đang tắt — thay đổi có hiệu lực khi bật"*); thẻ *Kết nối Extension* dùng nút *Đổi khóa kết nối* trực tiếp; bổ sung công tắc *Tự nhận máy chạy nền*; tab *Nghiệm thu* chuyển vào mục phụ để thanh tab gọn; gộp đủ nhóm lỗi vào tab *Lỗi*.
  - *Phạm vi đợt này*: giữ nguyên phần lõi và GAS, tách các cải tiến nghiệp vụ mới ở `Todo.md` mục 4 (tự cài Sheet bằng dán link `/exec`, 3 lựa chọn cấu hình kết nối, đếm tổng cờ trên Sheet) sang đợt nối tiếp ngay sau khi nghiệm thu giao diện mới.
- **Vai trò dữ liệu theo màn (bất biến khi nối động cơ):**
  - Màn Xem khách & Màn Trạng thái: chỉ đọc `Store`, `notices`, `SIDEBAR_SERVER_DATA` và `viewSyncInfo`; không tạo bản nháp.
  - 3 Form nhập liệu & Cài đặt lõi & Tài khoản/Cài đặt FBM & Giải xung đột: đọc ảnh chụp gốc (`record`) và ghi bản nháp vào `screenState` qua một cổng chung `hasUnsavedChanges()` dùng cho cả chuyển màn lẫn `beforeunload`.
  - Ô mật khẩu FBM (`PasswordField`): thành phần độc lập tự giữ chữ nhập trong trạng thái cục bộ (state/ref riêng), **tuyệt đối không đưa mật khẩu vào kho `screenState` hay `Store`**, chỉ trao chữ khi bấm Lưu hoặc Đăng nhập thử.
- **8 điểm lạ và hành vi lớp vẽ cũ bắt buộc tái dựng:**
  - Bịt 8 điểm lạ: (1) `openNoteForm` trong `activityForm` giữ ngăn xếp lồng không kích hoạt hộp chưa lưu nhầm; (2) thêm `viewSyncInfo` vào `ERROR_KINDS`; (3) một hàm `hasUnsavedChanges()` chung cho chuyển màn và `beforeunload`, bỏ `catch` rỗng; (4) tách riêng `ActionButton` và `MenuButton` (có mũi tên `▾`), không nút nào vừa chạy hành động vừa mở menu; (5) khóa công tắc tổng FBM khi `!ready`; (6) bổ sung ô `machineAutoTakeover` ở FBM; (7) gộp thao tác nội trang Cài đặt (lên/xuống/thêm/xóa/tab) vào một danh sách miễn hỏi rời trang; (8) đọc cờ `required` từ GAS ở *Khi kéo từ FBM*.
  - Giữ đủ 8 nhóm hành vi cũ: cổng chưa lưu, khóa nút khi bận + lớp phủ `inert`, đặt con trỏ sau hành động (`focusId`), giữ con trỏ khi vẽ lại lúc đang gõ, phím tắt Combo/Tìm khách (`↓/↑/Enter/Esc`), ô tự điền tô vàng (`recent`), thông báo đáy + hộp Thông báo, và hộp thoại quyết định.

### Chặng 1 — Chọn công nghệ bằng số đo

- [x] 1a Dựng khung `3_ShinCRM_UI/` với Vite + `vite-plugin-singlefile`, đóng gói 1 tệp HTML cho ứng viên chính A (`Preact + CSS Tokens + @floating-ui/dom`) và đối chứng B (`Preact + Tailwind CSS + @floating-ui/dom`).
- [x] 1b Đo trên GAS DEV và máy phát triển: ghi bảng số đo thực tế bên dưới.
- [x] 1c Chốt công nghệ theo số đo: **Ứng viên A (`Preact + CSS Tokens + @floating-ui/dom`, đóng gói Vite singlefile)**, gỡ các gói Tailwind đối chứng để giữ dự án gọn sạch và dễ đọc.

#### Bảng số đo Chặng 1 (đo ngày 2026-12-13)

| Hạng mục đo | Kết quả thật | Ghi chú |
|---|---|---|
| Mốc chuẩn `probeSidebarTemplate` trên GAS DEV (3 lần) | **541.883 ký tự**; dựng khung hết **224 ms / 191 ms / 385 ms** (trung vị **224 ms**) | Đã gồm cả động cơ lõi + lớp vẽ cũ (`ui/` 248.713B + `screen/` 76.920B + `style/` 52.575B + `vendor/` 53.665B = 431.873 byte, chưa tính phần vẽ `sync/`). |
| Ứng viên A (`Preact + CSS Tokens + @floating-ui/dom`) | **33.310 ký tự** (**33.351 byte**, gzip 13,41 kB), build 308 ms | Nhẹ hơn rõ rệt, giữ trọn thang 2/4/6/8/12px và CSS Tokens dễ đọc. |
| Ứng viên B (`Preact + Tailwind CSS + @floating-ui/dom`) | **41.084 ký tự** (**41.125 byte**, gzip 15,49 kB), build 363 ms | Nặng hơn A khoảng 7,77 KB ngay trên mẫu nhỏ, nhiều lớp tiện ích khó đọc hơn cho người tự tiếp quản. |
| Tốc độ lọc 1.700 khách giả trong Node | **0,723 ms** / lần gõ (trung bình 20 lần) | Đủ nhanh tức thì cho hộp tìm khách và Combo. |

### Chặng 2 — Dữ liệu mẫu, mẫu trang, màn đầu tiên

- [x] 2a Hàm dò DEV `probeUiSampleSnapshot` (`server/dev/UiFixtureProbe.js`) xuất bản chụp dữ liệu mẫu thật từ Sheet DEV (12/1.354 khách, 30/2.857 giao dịch, 7 danh mục, cài đặt, `SIDEBAR_SERVER_DATA`, `fbmStatus`, 0 khóa nhạy cảm) ra `3_ShinCRM_UI/src/fixtures/devSnapshot.json`. Thêm vào `DEV_RUNNER_ALLOWED` và bảng `2026.11.01 Hàm dò DEV.md`; tạo `mockStates.js` cho các trạng thái giả lập bổ sung.
- [x] 2b Dựng Tokens (`tokens.css`, `components.css`, `workbench.css`), bộ Component nền (`Icons`, `FloatingPopup`, `Buttons`, `Badge`, `HintIcon`, `Card`, `Field`, `PasswordField`, `Combo`, `Tabs`, `Dialog`, `NoticeBar`, `StatusStrip`) và 6 Mẫu trang chuẩn (`AppShell`, `DetailPage`, `MenuListPage`, `EditorPage`, `StatusPage`, `OverlayLayer`).
- [x] 2c Dựng Trang tổng hợp (`GalleryApp.jsx`, `galleryData.js`) cho xem đủ 6 Mẫu trang, mọi Component, đủ công tắc trạng thái và Nhật ký hành động `ACTIONS`.
- [x] 2c-verify Build `dist/index.html` (97.873 ký tự / 100.904 byte, đã gồm 65.850 byte `devSnapshot.json` và CSS trang thử), chạy Vite dev server và tự kiểm toàn diện bằng trình duyệt (`browser` subagent) ở bề rộng 300px: xác nhận khung trong 300px, 0 phần tử tràn ngang trên cả 5 chế độ, sửa 3 điểm phát hiện được (đo chuẩn 300px, tự đặt con trỏ ô tìm khách, xuống dòng nút dài hộp thoại) rồi kiểm tra lại đạt 100%.
- [x] 2d Dựng màn Cài đặt lõi (`src/screens/settings/`) đủ 6 trang cây GAS (`Cài đặt`, `Hệ thống`, `Sheet quản trị`, `Kiểu cột tự thêm`, `Ngầm định` → `Khi nhập trên Sidebar` / `Khi kéo từ FBM`) và đủ trạng thái từ 6 Mẫu trang.
- [x] 2e AI tự kiểm màn Cài đặt trên `http://localhost:4175/`: kiểm toàn bộ 6 trang ở khung 300px (`0` tràn ngang), cổng thay đổi chưa lưu, sắp xếp lại không bị hỏi nhầm, đổi Sheet tự xóa cột cũ, nhãn tiếng Việt đầy đủ, badge `Bắt buộc` từ GAS, lỗi đọc, phần hỏng (`corrupt`) có xác nhận, nhóm `Nâng cao` tự mở khóa khi lỗi; build `dist/index.html` đạt 136.301 ký tự / 140.937 byte (đã gồm 65.850 byte `devSnapshot.json`).
- [ ] 2f Chủ dự án duyệt màn Cài đặt.

### Chặng 3 — Các màn còn lại

- [ ] 3a Khung và màn Xem khách (header 5 nút, tìm khách, thẻ khách có nút Sửa, ghi chú, lịch sử tiếng Việt, nhãn đồng bộ).
- [ ] 3b Form Thêm/Sửa khách, Thêm/Sửa giao dịch, Ghi chú (kể cả mở lồng form Ghi chú từ form Giao dịch, ô `recent` tô vàng, lỗi gắn ô).
- [ ] 3c Màn Trạng thái / Chặn và các lớp đè (hộp chưa lưu, xung đột, bản ghi bận, hộp Thông báo).
- [ ] 3d Các màn FBM (header 1 công tắc tổng, 4 tab ngang, tab Cài đặt danh mục → sửa, ô mật khẩu `PasswordField` không vào kho, tab Kết quả & Giải xung đột).
- [ ] 3e Mỗi màn: AI tự kiểm như 2e rồi chủ dự án duyệt.

### Chặng 4 — Nối vào động cơ

- [ ] 4a Viết hợp đồng nối (mục 4) vào tài liệu 04, thay phần bộ máy vẽ cũ. Trình chủ dự án trước khi code.
- [ ] 4b Kho phát tín hiệu "đã đổi"; giao diện gọi `ACTIONS` và cổng bản nháp `screenState`. Bỏ các chỗ gọi vẽ tay.
- [ ] 4c Thay ba mối nối FBM (ô mật khẩu, `fbmSyncDraw`, hỏi kho thay vì hỏi DOM).
- [ ] 4d Khung Sidebar GAS nhét gói giao diện mới; tích hợp bước build vào `tests/gas.js --push`; gỡ lớp vẽ cũ (`client/ui/` phần vẽ, `client/screen/`, `client/style/`, phần vẽ `client/sync/`, `vendor/idiomorph`) trong cùng nhóm thay đổi.
- [ ] 4e Test: viết lại hoặc bỏ 60 tệp test dính lớp vẽ; thêm test cho mối nối (tín hiệu đổi, gọi hành động, ô mật khẩu không vào kho). `node tests/run.js` đạt.
- [ ] 4f Cập nhật `Cây thư mục code.md`, tài liệu 04, `AGENTS.md` mục 7 và tệp quy tắc `UI và Schema.md`.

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
