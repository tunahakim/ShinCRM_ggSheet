/**
 * Giao dịch gần nhất còn sống của mỗi khách, phía GAS: một công cụ cho sheet quản trị (cột giao dịch) và lượt kéo FBM (ngầm định theo lần nhập gần nhất). Phía Sidebar câu này chỉ do `Store.getLatestActivity` trả lời.
 *
 * Thứ tự theo tài liệu 05 Phần 8: ngày làm việc dạng `YYYY-MM-DD` lớn hơn là gần hơn, cùng ngày thì mã lớn hơn. Giao dịch đã xóa mềm không tính. Bên gọi truyền `read(record, tênTrường)` trả chuỗi so được, vì mỗi nơi giữ bản ghi theo khóa khác nhau (mã cột hay tên trường).
 */
function activityLatestKeep(latest, record, read) {
  var customerId = String(read(record, 'customerId') || '').trim();
  if (!customerId || String(read(record, 'recordStatus') || '') === 'deleted') { return latest; }
  var held = latest[customerId];
  if (!held) { latest[customerId] = record; return latest; }
  var day = String(read(record, 'workDate') || ''), heldDay = String(read(held, 'workDate') || '');
  if (day > heldDay || (day === heldDay && String(read(record, 'id') || '') > String(read(held, 'id') || ''))) { latest[customerId] = record; }
  return latest;
}
