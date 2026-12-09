/**
 * Bộ áp ngầm định cho bản ghi mới, một bản cho mọi kênh: lượt kéo FBM gọi ở GAS, form thêm mới gọi ở Sidebar bằng đúng mã nguồn này (`sidebarServerData()` in nguyên văn hàm vào khung Sidebar qua sổ `SIDEBAR_SHARED_FUNCTIONS`).
 *
 * Vì chạy ở hai phía, hàm phải tự đủ: không gọi hàm hay biến toàn cục nào, mọi thứ cần đi qua tham số. Bên gọi đọc dữ liệu (giao dịch gần nhất của khách) và truyền vào; đổi mốc ngày (`today`, `now`) thành ngày là việc của bên gọi (`resolve`), vì đồng hồ mỗi phía khác nhau.
 */

/**
 * Giá trị ngầm định cho các ô còn trống của `record`: `{ values, carried }`. Ô đã có giá trị (nhập tay, giá trị FBM, giá trị bên gọi biết trước) không bao giờ bị đè.
 * `declared` là khai đã kiểm của thực thể `{ tên: { kind, value } }`; `latest` là giao dịch gần nhất còn sống của cùng khách (`null` khi chưa có); `carried` là tên trường lấy từ `latest`, để Sidebar tô ô kế tục.
 */
function fieldDefaultsApply(record, declared, latest, resolve) {
  var filled = function (value) { return value !== undefined && value !== null && String(value).trim() !== ''; };
  var values = {}, carried = [];
  Object.keys(declared || {}).forEach(function (name) {
    if (record && filled(record[name])) { return; }
    var item = declared[name];
    if (item.kind === 'recent' && latest && filled(latest[name])) { values[name] = latest[name]; carried.push(name); return; }
    if (filled(item.value)) { values[name] = resolve(item.value, name); }
  });
  return { values: values, carried: carried };
}

/** Hàm thuần GAS in nguyên văn vào khung Sidebar, khóa là tên hàm. Khai dạng `var ... typeof` vì GAS nạp tệp không theo thứ tự cố định. */
var SIDEBAR_SHARED_FUNCTIONS = typeof SIDEBAR_SHARED_FUNCTIONS !== 'undefined' ? SIDEBAR_SHARED_FUNCTIONS : {};
SIDEBAR_SHARED_FUNCTIONS.fieldDefaultsApply = fieldDefaultsApply;
