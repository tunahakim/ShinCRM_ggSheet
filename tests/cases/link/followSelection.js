/** Sidebar đi theo ô đang chọn: khách chọn bằng hộp tìm chỉ bị kéo về khi người dùng đổi ô hoặc nhấp lưới; ô đổi khách ngầm chỉ bật trạng thái. */

const fs = require('fs');
const path = require('path');
const { section, check } = require('../../lib/assert');
const { dungHopLienKet, batDauLienKet } = require('../../lib/sidebar/hop-lien-ket');

function dungHopTheoO() {
  const h = dungHopLienKet(); batDauLienKet(h); h.Store.hasCustomer = () => true; h._picked = [];
  h.ACTIONS.setCurrentCustomer = ({ pick }) => { h._picked.push(pick); h.ScreenState.currentCustomerId = pick; };
  h.callServer = () => new Promise(() => {});
  return h;
}
const cellCtx = (wake, value, row) => ({ spreadsheetId: 'sheet-1', sheetName: 'Customer', cellRef: 'A' + (row || 4), row: row || 4, col: 1, wake, readStatus: 'ok', reads: [{ status: 'ok', matched: true, valueAddress: 'A' + (row || 4), value: value || 'KH-O' }] });
const goiTin = (h, tin) => h.sheetLinkOnMessage({ origin: h.SHEET_LINK_ORIGIN, data: Object.assign({ action: 'CRM_CONTEXT', nonce: h.SHEET_LINK_NONCE, spreadsheetId: 'sheet-1', seq: ++goiTin.seq, v: 2, gridRootFound: true }, tin) });
goiTin.seq = 0;

async function chay(so) {
  section('Sidebar — đi theo ô không đè khách chọn bằng hộp tìm');
  const h = dungHopTheoO();
  h.sheetLinkApplyContext(cellCtx('poll'));
  h.ACTIONS.setCurrentCustomer({ pick: 'KH-TIM' });
  h.sheetLinkApplyContext(cellCtx('poll'));
  h.sheetLinkApplyContext(cellCtx('poll'));
  check(so, 'đã chọn khách bằng hộp tìm: context lặp cùng ô cùng mã không kéo khách về ô đang đứng', h._picked, ['KH-O', 'KH-TIM']);
  h.sheetLinkApplyContext(cellCtx('canvasClick'));
  check(so, 'nhấp lại vào lưới thì khách theo ô', h._picked, ['KH-O', 'KH-TIM', 'KH-O']);
  h.ACTIONS.setCurrentCustomer({ pick: 'KH-TIM' });
  h.sheetLinkApplyContext(cellCtx('poll', 'KH-O', 5));
  check(so, 'đổi sang ô khác thì theo', h._picked.slice(-2), ['KH-TIM', 'KH-O']);

  section('Sidebar — ô đổi khách ngầm (công thức, sắp xếp) không kéo khách, chỉ bật trạng thái');
  const d = dungHopTheoO();
  d.sheetLinkApplyContext(cellCtx('poll', 'KH-A'));
  d.ACTIONS.setCurrentCustomer({ pick: 'KH-TIM' });
  d.sheetLinkApplyContext(cellCtx('poll', 'KH-B'));
  check(so, 'cùng ô, nhịp đọc thấy mã đổi: không đổi khách đang xem', d._picked, ['KH-A', 'KH-TIM']);
  check(so, 'trạng thái ô đổi khách ngầm được bật', d.SHEET_LINK_CELL_FOLLOW.drift, true);
  d.sheetLinkApplyContext(cellCtx('poll', 'KH-C'));
  d.sheetLinkApplyContext(cellCtx('poll', 'KH-D'));
  check(so, 'các gói đổi mã tiếp theo không làm gì thêm (không nháy màn)', [d._picked.length, d.SHEET_LINK_CELL_FOLLOW.drift], [2, true]);
  d.sheetLinkApplyContext(cellCtx('canvasClick', 'KH-D'));
  check(so, 'nhấp lại ô thì theo khách mới của ô và gỡ trạng thái', [d._picked.slice(-1)[0], d.SHEET_LINK_CELL_FOLLOW.drift], ['KH-D', false]);
  d.sheetLinkApplyContext(cellCtx('poll', 'KH-E', 9));
  d.ACTIONS.setCurrentCustomer({ pick: 'KH-TIM' });
  d.sheetLinkApplyContext(cellCtx('poll', 'KH-F', 9));
  d.sheetLinkApplyContext(cellCtx('poll', 'KH-G', 10));
  check(so, 'đổi sang ô khác thì theo và gỡ trạng thái', [d._picked.slice(-1)[0], d.SHEET_LINK_CELL_FOLLOW.drift], ['KH-G', false]);

  section('Sidebar — ô trống vừa có khách thì theo, không coi là đổi ngầm');
  const e = dungHopTheoO();
  e.Store.hasCustomer = (ma) => ma !== 'KH-CHUA';
  e.sheetLinkApplyContext(cellCtx('poll', 'KH-CHUA'));
  e.Store.hasCustomer = () => true;
  e.sheetLinkApplyContext(cellCtx('poll', 'KH-CHUA'));
  check(so, 'mã có trong ô nhưng RAM chưa có khách: RAM nạp xong thì theo ô', [e._picked, e.SHEET_LINK_CELL_FOLLOW.drift], [['KH-CHUA'], false]);

  section('Sidebar — ô trống hoặc mã sai không đè khách chọn bằng hộp tìm');
  const m = dungHopTheoO();
  m.Store.hasCustomer = (ma) => ma === 'KH-TIM';
  m._misses = [];
  m.screenViewSetSelectionMiss = (miss) => { m._misses.push(miss.kind); m.ScreenState.selectionMiss = miss; };
  const ma = m.ACTIONS.setCurrentCustomer;
  m.ACTIONS.setCurrentCustomer = (arg) => { ma(arg); m.ScreenState.selectionMiss = null; };
  const gasO = (row, cell, id) => ({ spreadsheetId: 'sheet-1', sheetName: 'Customer', cellRef: 'A' + row, row, col: 1, customerCell: cell, customerId: id || '' });
  m.sheetLinkApplyContext(gasO(99, 'empty'));
  m.ACTIONS.setCurrentCustomer({ pick: 'KH-TIM' });
  m.sheetLinkApplyContext(gasO(99, 'empty'));
  check(so, 'ô trống: GAS hỏi định kỳ trả lại cùng ô thì không đè khách vừa tìm', [m._misses, m.ScreenState.currentCustomerId], [['empty'], 'KH-TIM']);
  m.sheetLinkApplyContext(cellCtx('poll', 'SAI-1', 98));
  m.ACTIONS.setCurrentCustomer({ pick: 'KH-TIM' });
  m.sheetLinkApplyContext(cellCtx('poll', 'SAI-1', 98));
  check(so, 'ô mã sai: Extension gửi lại cùng ô thì không đè khách vừa tìm', [m._misses, m.ScreenState.currentCustomerId], [['empty', 'notFound'], 'KH-TIM']);
  m.sheetLinkApplyContext(cellCtx('canvasClick', 'SAI-1', 98));
  check(so, 'nhấp lại ô mã sai thì báo lại không tìm thấy', m._misses, ['empty', 'notFound', 'notFound']);
  m.sheetLinkApplyContext(gasO(97, ''));
  m.sheetLinkApplyContext(gasO(97, 'empty'));
  check(so, 'ô mới chưa biết kết quả, GAS đọc thay xong ở cùng ô thì báo', m._misses.slice(-1), ['empty']);

  section('Sidebar — tin Extension thiếu wake bị báo lỗi và bỏ');
  const w = dungHopTheoO();
  w.errorReport = (err, opts) => { w._errors.push([opts.key, String(err.message)]); return null; };
  w._errors = [];
  goiTin(w, { sheetName: 'Customer', cellRef: 'A4', row: 4, col: 1, reads: [{ status: 'ok', matched: true, value: 'KH-O' }] });
  check(so, 'tin không có wake: báo lỗi extensionContext, không đổi khách', [w._errors.map((x) => x[0]), w._picked], [['extensionContext'], []]);
  goiTin(w, { wake: 'keyboardHint', sheetName: 'Customer', cellRef: 'A4', row: 4, col: 1, reads: [{ status: 'ok', matched: true, value: 'KH-O' }] });
  check(so, 'wake sai giá trị cũng bị báo lỗi', w._errors.length, 2);
  goiTin(w, { wake: 'poll', sheetName: 'Customer', cellRef: 'A4', row: 4, col: 1, reads: [{ status: 'ok', matched: true, value: 'KH-O' }] });
  check(so, 'wake đúng thì theo ô bình thường', w._picked, ['KH-O']);

  section('Sidebar — Extension không thấy khối lưới thì báo cùng chỗ với mất kết nối Extension');
  const g = dungHopTheoO();
  g.sheetLinkExtensionAlive = () => true;
  goiTin(g, { wake: 'poll', gridRootFound: false, sheetName: 'Customer', cellRef: 'A4', row: 4, col: 1, reads: [] });
  check(so, 'vừa mất khối lưới: còn trong ân hạn, chưa báo', g.sheetLinkExtensionGridStale(), false);
  check(so, 'quá ân hạn: báo lỗi thời', g.sheetLinkExtensionGridStale(Date.now() + g.sheetLinkMs('EXTENSION_ACK_TIMEOUT_MS') + 1), true);
  goiTin(g, { wake: 'poll', gridRootFound: true, sheetName: 'Customer', cellRef: 'A4', row: 4, col: 1, reads: [] });
  check(so, 'khối lưới trở lại thì hết báo', g.sheetLinkExtensionGridStale(Date.now() + 100000), false);

  section('Extension — không nghe bàn phím, mọi context mang wake');
  const nguon = fs.readFileSync(path.join(__dirname, '..', '..', '..', '2_ShinCRM_Extension', 'content_scripts', 'scout', 'sheet_scout.js'), 'utf8');
  check(so, 'sheet_scout.js không còn nghe keydown, keyup, beforeinput', /addEventListener\(\s*['"](keydown|keyup|beforeinput)['"]/.test(nguon), false);
  check(so, 'sheet_scout.js gắn wake vào context và nâng phiên bản tin lên 2', [/context\.wake = wake/.test(nguon), /CONTEXT_VERSION = 2/.test(nguon)], [true, true]);
}

module.exports = { chay: chay };
