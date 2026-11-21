/**
 * Kiểm dải chữ (`client/ui/statusStrip.html`): thứ tự chọn dải từ ba kho. Chọn sai thứ tự là chỗ có thể hỏng âm thầm: dải đếm ngược hoàn tác bị thông báo che thì lệnh xóa bay đi mà người dùng không thấy nút Hoàn tác.
 */
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { section, check, ghiLoiNap } = require('../lib/assert');
const { domGia } = require('../lib/dom-gia');
const { taoHopCat } = require('../lib/load-gas');

async function chay(so) {
  section('Dải chữ — chọn một dải theo thứ tự ưu tiên từ ba kho');
  let hop;
  try { hop = napTheoSidebar(['client/ui/statusStrip.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html']); } catch (err) { return ghiLoiNap(so, 'nạp statusStrip', err); }
  let busyBlock = null, busyFree = null, undo = null, notices = [];
  hop.sidebarBusyTop = (block) => (block ? busyBlock : busyFree);
  hop.pendingDeleteStatus = () => undo;
  hop.noticeStripList = () => notices;
  const kind = () => { const s = hop.statusStripState(); return s && s.kind + ':' + s.text; };
  const dong = () => hop.statusNoticeState();

  check(so, 'cả ba kho rảnh thì không có dải nào', [kind(), dong()], [null, null]);
  notices = [{ line: 'Mất Extension', level: 'error', button: { label: 'Thử lại', action: 'reloadAll' } }, { line: 'Khác' }];
  const tin = dong();
  check(so, 'chỉ có thông báo: dòng báo ở đáy là thông báo đầu danh sách kèm +N, chỉ có nút riêng của thông báo (không còn nút Xem), bấm cả dòng mở danh sách, tông theo mức; dải tiến trình trống',
    [tin.kind, tin.text, tin.buttons.map((b) => b.action), tin.tone, hop.statusStripNode(tin).action], ['notice', 'Mất Extension · +1', ['reloadAll'], 'error', 'openNotices']);
  notices = [{ line: 'Lỗi không cần nút', level: 'error' }];
  check(so, 'thông báo không có hành động thì dòng báo không có nút nào', dong().buttons, []);
  notices = [{ line: 'Mất Extension', level: 'error', button: { label: 'Thử lại', action: 'reloadAll' } }, { line: 'Khác' }];
  check(so, 'không có việc bận thì dải tiến trình trống dù có thông báo', kind(), null);
  busyFree = 'Đang kiểm tra…';
  check(so, 'việc bận không khóa nằm ở dải tiến trình, thông báo vẫn ở dòng báo đáy (hai dòng cùng hiện)', [kind(), dong().text], ['busy:Đang kiểm tra…', 'Mất Extension · +1']);
  undo = 'Đã xóa 1 giao dịch — 5 giây';
  check(so, 'đếm ngược hoàn tác đứng trên việc bận không khóa, có nút Hoàn tác', [kind(), hop.statusStripState().buttons.map((b) => b.action)], ['undo:Đã xóa 1 giao dịch — 5 giây', ['undoDelete']]);
  busyBlock = 'Đang lưu…';
  check(so, 'việc bận có khóa đứng trên tất cả', kind(), 'busy:Đang lưu…');
  const cay = JSON.stringify(hop.statusStripNode(hop.statusStripState()));
  check(so, 'dải bận không có thanh chạy riêng: thanh duy nhất là dải tiến trình toàn cục', cay.indexOf('Progress') < 0, true);
  busyBlock = null; undo = null; busyFree = null; notices = [];
  check(so, 'hết việc thì cả hai dòng biến mất', [kind(), dong()], [null, null]);
  overlayNeoTheoDai(so);
}

/** Lớp phủ bận bắt đầu từ đáy dải chữ khi dải đang hiện (dải nằm trên lớp phủ, không bị tối đi), từ đáy dải tiến trình khi dải ẩn. */
function overlayNeoTheoDai(so) {
  const dom = domGia();
  const them = (id, bottom) => { const el = dom.document.createElement('div'); el.id = id; el.rect = { left: 0, top: 0, bottom, right: 300 }; dom.root.appendChild(el); return el; };
  them('sidebar-progress', 53); const dai = them('sidebar-status', 90); dai.hidden = false;
  const overlay = dom.document.createElement('div'); overlay.id = 'shin-busy-overlay'; overlay.hidden = true; dom.document.body.appendChild(overlay);
  const hop = napTheoSidebar(['client/ui/progress.html', 'client/ui/statusStrip.html'], taoHopCat({ document: dom.document, window: {} }));
  hop.statusStripPaint = () => null;
  const xong = hop.sidebarBusyBegin('Đang lưu…', { block: true });
  check(so, 'lớp phủ bắt đầu từ đáy dải chữ đang hiện', overlay.style.top, '90px');
  dai.hidden = true; xong(); hop.sidebarBusyBegin('', { block: true });
  check(so, 'dải chữ ẩn thì lớp phủ bắt đầu từ đáy dải tiến trình', overlay.style.top, '53px');
}

module.exports = { chay };
