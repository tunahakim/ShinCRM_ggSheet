/**
 * Kiểm vùng đáy (`client/ui/bottomBar.html`): thứ tự chọn dải từ ba kho. Chọn sai thứ tự là chỗ có thể hỏng âm thầm: dải đếm ngược hoàn tác bị thông báo che thì lệnh xóa bay đi mà người dùng không thấy nút Hoàn tác.
 */
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { section, check, ghiLoiNap } = require('../lib/assert');

async function chay(so) {
  section('Vùng đáy — chọn một dải theo thứ tự ưu tiên từ ba kho');
  let hop;
  try { hop = napTheoSidebar(['client/ui/bottomBar.html']); } catch (err) { return ghiLoiNap(so, 'nạp bottomBar', err); }
  let busyBlock = null, busyFree = null, undo = null, notices = [];
  hop.sidebarBusyTop = (block) => (block ? busyBlock : busyFree);
  hop.pendingDeleteStatus = () => undo;
  hop.noticeList = () => notices;
  const kind = () => { const s = hop.bottomBarState(); return s && s.kind + ':' + s.text; };

  check(so, 'cả ba kho rảnh thì không có dải', kind(), null);
  notices = [{ line: 'Mất Extension', level: 'error', button: { label: 'Thử lại', action: 'reloadAll' } }, { line: 'Khác' }];
  const tin = hop.bottomBarState();
  check(so, 'chỉ có thông báo: dải thông báo đầu danh sách kèm +N, nút riêng đứng trước nút Xem, tông theo mức',
    [tin.kind, tin.text, tin.buttons.map((b) => b.action), tin.tone], ['notice', 'Mất Extension · +1', ['reloadAll', 'openNotices'], 'error']);
  busyFree = 'Đang kiểm tra…';
  check(so, 'việc bận không khóa đứng trên thông báo', kind(), 'busy:Đang kiểm tra…');
  undo = 'Đã xóa 1 giao dịch — 5 giây';
  check(so, 'đếm ngược hoàn tác đứng trên việc bận không khóa, có nút Hoàn tác', [kind(), hop.bottomBarState().buttons.map((b) => b.action)], ['undo:Đã xóa 1 giao dịch — 5 giây', ['undoDelete']]);
  busyBlock = 'Đang lưu…';
  check(so, 'việc bận có khóa đứng trên tất cả', kind(), 'busy:Đang lưu…');
  busyBlock = null; undo = null; busyFree = null; notices = [];
  check(so, 'hết việc thì dải biến mất', kind(), null);
}

module.exports = { chay };
