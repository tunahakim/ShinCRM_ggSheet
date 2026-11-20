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
  // Cửa gọi GAS của form khi mở sửa (đọc cột đồng bộ): mặc định trả "không có dòng"; ca nào cần câu trả lời khác thì gán lại.
  // Nhãn đồng bộ của màn xem: mặc định chưa có giao dịch nào có nhãn, khách có nhãn "Đã đồng bộ" và mã FBM.
  const nhanMau = (payload) => ({ ok: true, customer: { fbmCustomerCode: 'ALT001', label: { text: 'Đã đồng bộ', tone: 'ok' } }, activities: (payload.activityIds || []).reduce((acc, id) => { acc[id] = { text: 'Đã đồng bộ', tone: 'ok' }; return acc; }, {}) });
  if (typeof hop.fbmSyncCommand !== 'function') { hop.fbmSyncCommand = (lenh, payload) => lenh === 'record_sync_labels' ? Promise.resolve(nhanMau(payload || {})) : Promise.resolve({ ok: true, found: true, labels: { fbmId: 'FBM ID', fbmCustomerCode: 'Mã khách FBM', fbmHash: 'Dấu vân FBM', syncStatus: 'Tình trạng đồng bộ', syncedAt: 'Đồng bộ lúc' }, types: { fbmId: 'TEXT', fbmCustomerCode: 'TEXT', fbmHash: 'TEXT', syncStatus: 'TEXT', syncedAt: 'DATE' }, values: { fbmId: 'F1', fbmCustomerCode: 'ALT001', fbmHash: 'h', syncStatus: 'Đã đồng bộ', syncedAt: '2026-11-01 10:00' } }); }
  return document;
}

module.exports = { khungGia, VUNG };
