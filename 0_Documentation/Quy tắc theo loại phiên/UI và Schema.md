# Quy tắc riêng phiên UI và Schema

Chỉ đọc tệp này khi phiên có chạm giao diện Sidebar, screen schema, component, CSS hoặc catalog/resolver trình bày. Quy tắc chung toàn repo nằm ở `AGENTS.md`; tệp này chỉ thêm phần riêng, không nhắc lại.

## Schema

- Screen schema chỉ mô tả ý định và hành vi người dùng: cấu trúc, vùng/ID, nhãn, `action`, dữ liệu và trạng thái tương tác; không mô tả cách trình bày.
- Không đưa vào screen schema: `className`, `rootClass`, `classes`, `*Class`, selector DOM, chuỗi CSS, `style` tự do, token `primary/error/muted`.
- `action` là hợp đồng hành vi; không thêm `purpose` hay trường diễn giải trùng khi `action` đã đủ nghĩa.
- Thứ GAS khai (mã và tên kiểu lượt, mức quét, tiến trình nền...) thì schema không gõ lại mã hay nhãn: lấy từ `SIDEBAR_SERVER_DATA`, dữ liệu GAS chèn một lần lúc dựng khung qua `sidebarServerData()` (`server/entry/Menu.js`), module tự đăng ký vào `SIDEBAR_SERVER_DATA_PROVIDERS`. Schema chỉ giữ phần riêng của giao diện (lời giải thích theo mã, id ô) và ném lúc nạp khi hai bên lệch. Kênh này chỉ cho dữ liệu không đổi trong lúc Sidebar mở; state sống vẫn đi qua lời gọi GAS.
- Chữ trên nút và hộp xác nhận (ví dụ "Đăng nhập thử", "Hủy phiên cũ và đăng nhập") là câu chữ riêng của giao diện, viết cho người đang bấm, nên schema tự khai dù có lúc trùng chữ với tên kiểu lượt trong Log; không lấy từ tên lượt của GAS. Chỉ chỗ Sidebar hiện tên để người dùng chọn hoặc nhận ra kiểu lượt (menu Mức quét, danh sách tiến trình nền) mới phải lấy từ dữ liệu GAS.

## Trình bày và component

- Cách trình bày (`variant`, `tone`, `level`...) được ánh xạ tập trung ở lớp UI/catalog/resolver; schema chỉ khai dữ liệu có nghĩa với người dùng. Builder từ chối `className`, `style` và mọi khóa ngoài danh sách tham số của component.
- Mỗi quyết định trình bày và mỗi trạng thái chỉ có một nơi sở hữu; không khai lại map/class, không ghép class trực tiếp ở controller.
- Chỉ tạo component mới khi **cấu trúc** khác; khác nhãn, dữ liệu, `action` hoặc callback thì truyền tham số. Component mới phải vào danh mục ở tài liệu 04 và có kiểm thử đi kèm; chỉ dựng khi có màn đang dùng. Lớp CSS đặt theo vai trò, không chứa tên màn.
- Thứ giống nhau về hành vi hoặc hình thức thì làm một lần: phần giống là công cụ dùng chung, phần khác là tham số hoặc dữ liệu truyền vào. Trước khi dựng hay giữ một component, đặt nó cạnh những cái na ná và kê điểm khác; nếu chỉ khác cách mở, nguồn dữ liệu, việc làm sau khi chọn, nhãn hay số lượng thì là cùng một component với tham số khác. Component phức tạp là người điều phối (`AGENTS.md` mục 2) gọi component và công cụ đơn giản hơn, không tự làm lại việc của chúng.
- Mọi component là Block. `align` của Block là cách nó xếp nội dung của chính nó và được đặt cố định một lần trong danh mục, không phải tham số màn chọn; vị trí của khối do khung chứa quyết.
- Con của `RowGroup` luôn là `Row`; độ rộng ô chỉ là `fill`, `fit`, `fixed` hoặc `ratio` (không `%`, không px tự do). Luật đầy đủ ở tài liệu 03 Phần 8.
- Lề ngoài (`margin`) của mọi Block bằng 0; khoảng cách giữa con do khối mẹ quyết bằng `gap`, theo thang 2 / 4 / 6 / 8 / 12px gắn với vai (tài liệu 03 Phần 8); số px chỉ nằm ở `client/style/tokens.html`.
- Mọi ô nhập khai `bind` và có `id` duy nhất; chữ đang gõ chỉ có một chỗ cất là kho trạng thái màn, và vẽ lại đi qua một đường duy nhất là dựng cây từ kho rồi so khớp (tài liệu 04 Phần 6). Không đọc ngược giá trị từ DOM, không vá DOM từng vùng trong module.
- Mỗi khóa thông báo khai cách tắt và cách hiện trong bảng, bên gọi không chọn (tài liệu 10 Phần 8); không hẹn giờ tắt viết tay.
- ShinCRM là dự án một người dùng: chỉ làm thứ quan trọng, ít cơ chế na ná nhau, ít code là cách chống lỗi rẻ nhất.
- Không có domain nào được stylesheet hay hàm tạo `className` riêng; component có hành vi riêng chỉ giữ hành vi, vỏ dựng bằng danh mục. Chạm DOM ngoài bộ vẽ chỉ có hai loại: tệp hành vi đặt số đo tính lúc chạy (`top`, `left`, `width`, `height`) và lớp trạng thái tạm bên trong component có hành vi (Tài liệu 04 Phần 4).
- Giao diện dùng CSS thuần và SVG nội tuyến, không dùng khung thư viện giao diện (thư viện so khớp DOM ở tài liệu 04 là ngoại lệ đã chốt). `spatialConfig` giữ mọi quyết định không gian của một Block. Vẻ ngoài trong `9_Code_cu_tham_chieu/src/ui/Styles.html` là đặc tả hình thức: chỉ đọc, không sửa code cũ.

## Kiểm thử

- Mỗi quy tắc schema/UI quan trọng phải có kiểm thử tự động chặn tái phạm, không chỉ dựa vào trí nhớ hay review tay.
- Nâng trần hay thêm dòng ngoại lệ ở `tests/cases/uiChan/ngoaiLe.js` và `tests/cases/uiChanTran.js` là vi phạm quy tắc; chỉ làm khi chủ dự án duyệt. Hai tệp đó chỉ được co lại.
