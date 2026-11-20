# Câu hỏi đêm

ĐẶC BIỆT QUAN TRỌNG: ĐÂY KHÔNG PHẢI TÀI LIỆU LƯU TRỮ LÂU DÀI, CÁI GÌ XỬ LÝ ĐƯỢC RỒI THÌ XÓA ĐI NGAY, XÓA HẲN, KHÔNG DẤU VẾT. KHÔNG ĐƯỢC ĐỂ FILE NÀY PHÌNH TO

Nơi ghi những chỗ tài liệu không nói rõ mà phiên code gặp phải lúc chủ dự án không có mặt. Luật xử lý là **Phương án A**: ghi câu hỏi vào đây, chọn cách an toàn nhất để đi tiếp, ghi rõ đã chọn gì. Chủ dự án đọc rồi trả lời; câu nào trả lời xong thì xóa hẳn khỏi đây và mang câu trả lời vào tài liệu thiết kế hoặc code.

Cách viết một mục: một đầu đề ngắn, rồi tối đa vài câu.

## Đang mở

### Refactor UI 6b: ba việc để lại (chat điều phối quyết 2026-11-20)

Màn xung đột lấy lại dấu hiệu ô đang chọn bằng một `tone` dùng chung của `Textarea`; công tắc nháp thẻ Cài đặt FBM chuyển sang `Toggle` có `bind` với bộ bấm chung đảo bool trong kho; `Progress` nhận trạng thái `waiting` để giữ hiệu ứng chờ. Cả ba làm ở chặng 7, ghi trong checklist.

### Refactor UI: đăng ký Choice thay StandaloneControl menu

Chat điều phối duyệt 2026-11-20: `Choice` có sẵn trong bảng component đã duyệt ở thiết kế đích mục 4 nên đăng ký vào `UI_CATALOG` không tính là component mới. Đã làm ở chặng 6b: bốn chỗ dùng (Loại đồng bộ, Mức quét, chọn tất cả của màn xung đột, hướng nền) chuyển sang `Choice`, xóa kiểu menu của `StandaloneControl` cùng đầu dò của nó. Nâng trần cỡ tệp `uiCatalog.html` +1 dòng và `uiComponents.html` +3 dòng chỉ vì dòng đăng ký và hàm dựng của `Choice`.

### Refactor UI: thư viện so khớp và phạm vi test chặn

Chủ dự án cho phép tải 2026-11-19. Đã tải `idiomorph` 0.8.0 (giấy phép 0BSD) và `morphdom` 2.7.8 (MIT) từ registry npm, khớp mã băm `integrity`, không có `fetch`/`eval`. Tự quyết: chỉ đưa `idiomorph` vào repo (`client/vendor/`, bọc `<script>` trong tệp `.html`), `morphdom` để ngoài repo làm dự phòng, chỉ đưa vào nếu `idiomorph` không chạy được trên GAS. Thư viện tính là một phần của bộ vẽ nên được đưa vào danh sách bộ vẽ của test chặn thay vì thêm ngoại lệ; việc này không nới luật cho code của ShinCRM. Tự quyết thêm (chặng 3): giữ ô đang gõ bằng tùy chọn `ignoreActiveValue` của thư viện (giữ chữ và vùng bôi đen, vẫn cập nhật thuộc tính như khóa, màu lỗi) chứ không dùng `ignoreActive` như thiết kế đích ghi, vì `ignoreActive` bỏ qua cả nút đang có con trỏ nên nút bật tắt vừa bấm không đổi trạng thái. Trạng thái do hành vi giữ trên DOM (popup đang mở, khối thu gọn) vẫn bị vẽ lại xóa như trước, không tệ hơn đường `innerHTML` cũ.

### Refactor UI chặng 3d: ô mật khẩu FBM không vào kho trạng thái

Thiết kế đích nói mọi ô nhập khai `bind` và ghi vào kho. Tự quyết tạm (an toàn hơn): ô mật khẩu FBM là ngoại lệ có tên, không ghi vào kho, chỉ đọc giá trị lúc bấm Lưu hoặc Thử đăng nhập như hiện nay. Lý do: kho là thứ được vẽ lại, so sánh thay đổi và có thể bị in vào thông báo lỗi; giữ mật khẩu ngoài kho bịt đường mật khẩu lọt vào Log hay thông báo bằng kiến trúc, thay vì nhờ từng chỗ nhớ che. Hệ quả: vẽ lại không xóa chữ mật khẩu đang gõ nhờ so khớp giữ ô đang có con trỏ; rời màn Tài khoản giữa chừng thì mật khẩu chưa lưu mất. Chủ dự án muốn mật khẩu cũng sống qua đổi màn thì báo lại.

### Thu hẹp bảng khóa Block: `elements` và `label` không còn là khóa chung

Phép kiểm mới `tests/cases/blockKeys.js` bắt được bốn cặp vai–khóa mà bản khai nhận rồi bỏ đi: `label` trên `box`, `card`, `row`, `text`. Tự quyết: dời `elements` xuống ba vai chứa con và `label` xuống bốn vai có chữ, nên `Card({ label: 'GHI CHÚ' })` từ nay hét lên và chỉ dẫn sang `title`. Không dòng khai nào trong code hiện tại bị ảnh hưởng. Đã thêm một câu về luật phạm vi vào tài liệu 04 Phần 4.

### Máy chạy nền (B6): các lựa chọn tạm

Tự quyết khi làm B6, chủ dự án xem lại: (1) tắt công tắc tổng hoặc lịch nền thì mọi máy tắt chuông, bật lại thì Sidebar đánh thức máy đang mở; (2) chưa giao máy nào thì không máy nào tự nhận, kể cả khi bật "Tự nhận máy nền"; (3) người dùng dừng lượt nền thì kết quả tiến trình ghi là bỏ (`dropped`), không tính lỗi để dời giờ thử lại; (4) Giữ phiên tốn hai request mỗi lần (dò phiên rồi đếm khách); (6) Sidebar mở gửi cấu hình relay không đổi thì Extension chỉ đặt lại chuông, không hỏi GAS (cấu hình mới mới hỏi); (7) Sidebar ở máy không chở lượt hỏi GAS mỗi 60 giây (dùng lại `FBM_SYNC_RUN_SILENCE_MS`); (8) máy chưa cài Extension chỉ báo trong card máy nền, không ghi Log vì không phải lỗi.

### Refactor UI chặng 4: `className` và validator cây chưa chặn cứng ở builder

Bỏ hẳn `className` khỏi builder hay bắt builder ném lỗi khi cây sai luật thì toàn bộ màn FBM và màn trạng thái ném lỗi lúc dựng, test của chúng đỏ, tức phải chuyển các màn đó ngay trong chặng 4 (việc của chặng 6). Tự quyết tạm: component mới của bảng đăng ký từ chối `className` và luôn dựng cây đúng luật; các vai cũ còn nhận `className` được khai trong bảng đăng ký là tham số cũ và đếm theo bảng ở ngoại lệ `builder-nhan-class` (chỉ được co); validator cây là hàm lõi mà test gọi, vi phạm cũ vẫn ở danh sách ngoại lệ. Chặng 6 chuyển màn nào thì bỏ tham số cũ và dòng ngoại lệ của màn đó.

## Refactor UI: bỏ chạy song song hệ cũ từ chặng 4 (chat điều phối quyết 2026-11-19, chủ dự án giao)

Chọn cách ở giữa: không giữ màn chưa chuyển chạy được (được hỏng trên DEV, kể cả màn đồng bộ FBM cho tới chặng 6b), nhưng vẫn chuyển từng màn theo thứ tự và đọc code cũ làm bản yêu cầu trước khi viết lại. Lý do: bỏ được phần cầu nối và phân loại ngoại lệ (ước tiết kiệm 20–30% chặng 4–6) mà không dồn lỗi về cuối và không mất các bản vá ẩn trong code cũ. Ghi ở checklist mục "Cách điều phối". Hệ quả cần biết: trong lúc làm, muốn thử đồng bộ FBM trên DEV thì dùng bản `main`.

## Refactor UI: nâng trần popupList.html ở chặng 4b (chat điều phối quyết 2026-11-19, chủ dự án giao)

Gộp ba bộ dựng dòng popup (listPicker, choiceMenu, customerPicker, đã xóa, repo giảm khoảng 360 dòng) vào `client/ui/popupList.html` làm tệp vượt trần 331/317 dòng. Chọn nâng trần vừa đủ (khoảng 335 dòng) thay vì tách tệp theo số dòng (trái `AGENTS.md` mục 7, lại phải thêm ngoại lệ) hay nén chú thích (mất ghi chú cạm bẫy).

## Refactor UI: hai ngoại lệ cây cho slot lịch sử khách ở chặng 4d (chat điều phối quyết 2026-11-19)

Đưa cây do `SLOTS` sinh vào test luật cây làm lộ vi phạm có sẵn của `slotActivityRow` (RowGroup chứa Text: 3; Row trong Row: 6, ở kịch bản khách có 3 giao dịch). Sửa gốc là chuyển dòng lịch sử sang `ListItem`, việc của chặng 6d. Chọn ghi đúng 2 dòng ngoại lệ kèm lý do và trỏ ở checklist 6d, thay vì bỏ slot khỏi kịch bản (test sẽ không thấy vi phạm).

## Refactor UI 6a: ba quyết định của form (chat điều phối đã duyệt)

Chat điều phối duyệt cả ba, kèm điều kiện đã làm. (1) `Combo` (kind list/customer) vẽ khung popup chung và đi qua họ popup có sẵn (`PopupList`, `popupKeys`, `popupSource`, `popupFilter`); không có bàn phím hay lọc riêng; `renderCombo` cũ đã xóa. (2) Tham số mới của `Field`/`Input`/`Textarea`: `inputType` (`numeric` dùng lại `valueTextNumber`, giá trị gửi GAS là số thô), `tone` (`carried` là một giá trị trong bảng tone, không cờ riêng), `variant: tall`, `required` lấy từ schema. (3) `Collapse` dạng nhóm có `title`: `prefKey` chỉ nhận núm đã khai ở `PREFS_FORM_GROUPS` (test chặn khóa lạ); nhóm có ô lỗi tự mở chỉ đổi hiển thị của lần vẽ đó, không ghi đè núm đã lưu.

Sáu điểm rà soát lớp 2 (chat điều phối quyết, chủ dự án giao toàn quyền): sửa năm điểm (nhóm bị ép mở thì nút tắt; ô đồng bộ qua cùng hàm chữ với ô hiển thị; `syncInfo` ghi qua cổng theo khung `screenStateFrameUiSet`; `schemaCheckForm` kiểm `fold` và `sync`; chữ trạng thái là `optionLabels` khai ở trường); dời làm mới thông tin đồng bộ khi đồng bộ FBM ghi vào bản ghi đang mở sang 6b.

Bốn lỗi hiển thị form (chat điều phối giao): mũi tên ▾ nay hiện ở mọi `Combo`, kể cả ô tìm khách ở đầu Sidebar, vì Combo và Choice cùng một khung theo lệnh chủ dự án; mũi tên ăn 24 pixel bên phải ô tìm, chấp nhận. Nếu ô tìm khách thấy chật thì tách riêng ở chặng 7, chưa làm.

## Refactor UI 6c: màn Cài đặt là một màn cuộn, mỗi phần một thẻ (lựa chọn tạm của phiên con)

Chọn một màn cuộn có một Card cho mỗi phần (Vận hành, Dữ liệu, ngầm định Sidebar, ngầm định FBM) thay vì mỗi phần một màn con, vì mọi phần dùng chung một khung, một bộ lưu cả gói và một cổng chưa lưu; thêm phần mới chỉ là thêm một dòng khai phía GAS. Nếu chủ dự án muốn chia tab thì đổi ở `settingsScreenBody`, không đụng GAS.

## Refactor UI 6d: nâng trần hai tệp danh mục (chat điều phối duyệt)

Nâng trần `uiCatalog.html` lên 19843 byte và `uiComponents.html` lên 214 dòng / 13864 byte vì ListItem ba tầng, tông Text và biến thể danger của IconButton thuộc danh mục đã duyệt ở thiết kế đích mục 9; đổi lại đã xóa `client/style/slots.html`, ba hàm cũ của Field và hai ngoại lệ `loi:view:slot-khach`. Xóa mục này khi chủ dự án đã xem.
