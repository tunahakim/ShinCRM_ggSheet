/**
 * Kho mẫu của Sidebar: ba khách (một đã xóa mềm, một trống tên) và ba giao dịch của khách đầu (giao dịch giữa theo thời gian đã xóa mềm), cùng `ctx` mà bộ vẽ truyền vào slot. Dùng chung cho ca slot và kịch bản cây, để cây dòng do `SLOTS` sinh được kiểm trên cùng dữ liệu.
 */

const { dungHop } = require('../dung-hop');

/** Ba khách và ba giao dịch dùng cho cả nhóm ca. Giao dịch ở giữa theo thứ tự thời gian là bản ghi đã xóa mềm, để chứng minh nó không bị dồn xuống cuối. */
const KHACH = [
  { id: 'CUS-000001', companyName: 'Công ty Thép Hòa Phát', taxNumber: '0900123456', phone: '0912345678', province: 'Hà Nội', contactPerson: 'Anh Tuấn', recordStatus: 'active' },
  { id: 'CUS-000002', companyName: 'Thép Việt Đức', taxNumber: '0900999888', phone: '0987654321', province: 'Hải Phòng', recordStatus: 'deleted' },
  { id: 'CUS-000003', companyName: '', taxNumber: '', recordStatus: 'active' }
];

/** Ba giao dịch dùng cho cả nhóm ca. ACT-000002 vẫn giữ `contractValue` để chứng minh dòng lịch sử **không** vẽ tiền nữa, còn ACT-000001 để trống sản phẩm để chứng minh node sản phẩm không sinh ra khi rỗng. */
const GIAO_DICH = [
  { id: 'ACT-000001', customerId: 'CUS-000001', workDate: '2026-09-01', taskType: 'Gọi điện', product: '', content: 'Chào hàng lần đầu', contractValue: '', recordStatus: 'active' },
  { id: 'ACT-000002', customerId: 'CUS-000001', workDate: '2026-09-03', taskType: 'Chốt đơn', product: 'Thép hộp', content: 'Khách đồng ý giá', contractValue: 1200000, recordStatus: 'active' },
  { id: 'ACT-000003', customerId: 'CUS-000001', workDate: '2026-09-02', taskType: 'Gửi báo giá', product: 'Thép tấm', content: 'Gửi bản chào\nkèm chiết khấu', contractValue: 0, recordStatus: 'deleted' }
];

/** Gieo kho mẫu vào hộp cát đã nạp `schemaAccess`, `store`, `prefs`; `nac` là nấc lọc lịch sử (`Prefs.activityView`). */
function gieoKho(hop, nac) {
  hop.Schema = hop.buildSchema(dungHop().hop.DATA_SCHEMA);
  hop.storeReset();
  hop.prefsReset();
  KHACH.forEach((c) => hop.Store.upsertRecord('customer', c));
  GIAO_DICH.forEach((a) => hop.Store.upsertRecord('activity', a));
  hop.Store.activityState = hop.STORE_READY;
  if (nac) { hop.prefsSet('activityView', nac); }
  return hop;
}

/** `ctx` mà engine truyền vào slot: `{entity, records, screen}`. */
function ctxCua(hop, khachId, them) {
  const records = them || {};
  if (khachId) { records.customer = hop.Store.getCustomer(khachId); }
  return { entity: 'customer', records: records, screen: 'view' };
}

module.exports = { gieoKho, ctxCua };
