/**
 * Kiểm danh sách hành động cổng "thay đổi chưa lưu" không giữ lại: xem và tắt thông báo phải chạy được khi form đang sửa dở, hành động khác vẫn bị giữ.
 */
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { domGia } = require('../lib/dom-gia');
const { taoHopCat } = require('../lib/load-gas');
const { section, check, ghiLoiNap } = require('../lib/assert');

async function chay(so) {
  section('Cổng chưa lưu — hành động miễn giữ lại');
  const dom = domGia();
  let hop;
  try { hop = napTheoSidebar(['client/ui/unsavedChanges.html'], taoHopCat({ document: dom.document, window: {} })); } catch (err) { return ghiLoiNap(so, 'nạp unsavedChanges', err); }
  hop.unsavedChangesOpen = () => {};
  hop.unsavedChangesApplyFields = () => {};
  hop.unsavedChangesRegisterSurface('form', () => ({ read: () => ({ editing: true, dirty: true, fieldIds: [] }), canRun: () => false }));
  const giu = (action) => hop.unsavedChangesGuardTransition({ action }, () => null);
  check(so, 'đang sửa dở: xem và tắt thông báo, trả lời hộp, gập mở nhóm của form không bị giữ lại', ['openNotices', 'noticeDismiss', 'dialogChoose', 'toggleFormGroup'].map(giu), [false, false, false, false]);
  check(so, 'đang sửa dở: hành động khác (chọn khách, đổi màn) vẫn bị giữ lại', ['setCurrentCustomer', 'reloadAll'].map(giu), [true, true]);
}

module.exports = { chay };
