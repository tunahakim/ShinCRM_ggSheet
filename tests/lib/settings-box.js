/** Hộp cổng cài đặt có sheet Category (giá trị Xác thực cho trước) và Log, cùng phép lọc thông báo theo chủ đề: khung chung của các ca cài đặt và ngầm định. */
const { dungHop, ghiO } = require('./dung-hop');

/** Hộp có sheet Category mang các giá trị Xác thực `verifyValues`, và các phần cài đặt đã lưu `saved`. */
function buildSettingsBox(saved, verifyValues) {
  const box = dungHop({ sheets: ['Category', 'Log'], caiDat: saved });
  const first = box.hop.SHEET_LAYOUT.Category.firstDataRow;
  (verifyValues || ['Đã xác thực', 'Chưa xác thực']).forEach((value, i) => ghiO(box, 'Category', first + i, '@CAT_XAC_THUC', value));
  return box;
}

/** Thông báo đang có của một chủ đề. */
function noticesOf(hop, topic) {
  return hop.noticeList().filter((n) => n.topic === topic);
}

module.exports = { buildSettingsBox, noticesOf };
