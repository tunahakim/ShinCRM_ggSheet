/**
 * Khung sidebar giả: bốn vùng cố định dựng trên DOM giả (`dom-gia.js`), đủ cho `renderScreen` và `renderTarget` chạy trong Node mà không phải mở sidebar trên Google.
 *
 * Vùng và mọi phần tử bộ vẽ tạo ra là nút thật trong một cây, nên vẽ lại cả vùng thì card con cũ biến mất đúng như trình duyệt, không cần bắt chước riêng. `_els[id]` tra sống theo id trên cây, nên phần tử chưa vẽ hoặc đã bị gỡ trả `null`.
 */

const { GiaDocument, TOAN_CUC_DOM } = require('./dom-gia');

const VUNG = ['sidebar-header', 'sidebar-info', 'sidebar-body', 'sidebar-footer'];

/** Gắn khung vào hộp cát: `hop.document` là khung mới, kèm các tên toàn cục DOM mà bộ vẽ cần. Trả về document đó. */
function khungGia(hop) {
  if (!hop) { throw new Error('khungGia cần hộp cát để gắn document và tên toàn cục DOM'); }
  const document = new GiaDocument();
  const goc = document.addRoot('sidebar-root');
  VUNG.forEach((id) => { const vung = document.createElement('div'); vung.id = id; goc.appendChild(vung); });
  document._els = new Proxy({}, { get: (t, id) => document.getElementById(id) });
  Object.keys(TOAN_CUC_DOM).forEach((key) => { hop[key] = TOAN_CUC_DOM[key]; });
  hop.document = document;
  return document;
}

module.exports = { khungGia, VUNG };
