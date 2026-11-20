/** Sidebar đi theo ô đang chọn: khách chọn bằng hộp tìm không bị kéo về ô chỉ vì gõ phím hay context lặp lại. */

const { section, check } = require('../../lib/assert');
const { dungHopLienKet, batDauLienKet } = require('../../lib/sidebar/hop-lien-ket');

async function chay(so) {
  section('Sidebar — đi theo ô không đè khách chọn bằng hộp tìm');
  const h = dungHopLienKet(); batDauLienKet(h); h.Store.hasCustomer = () => true; h._picked = [];
  h.ACTIONS.setCurrentCustomer = ({ pick }) => { h._picked.push(pick); h.ScreenState.currentCustomerId = pick; };
  h.callServer = () => new Promise(() => {});
  const cellCtx = (hint, value, row) => ({ spreadsheetId: 'sheet-1', sheetName: 'Customer', cellRef: 'A' + (row || 4), row: row || 4, col: 1, hint, reads: [{ status: 'ok', matched: true, value: value || 'KH-O' }] });
  h.sheetLinkApplyContext(cellCtx(''));
  h.ACTIONS.setCurrentCustomer({ pick: 'KH-TIM' });
  h.sheetLinkApplyContext(cellCtx('keyboardHint'));
  h.sheetLinkApplyContext(cellCtx(''));
  check(so, 'đã chọn khách bằng hộp tìm: phím gõ hay context lặp cùng ô không kéo khách về ô đang đứng', h._picked, ['KH-O', 'KH-TIM']);
  h.sheetLinkApplyContext(cellCtx('canvasClick'));
  check(so, 'nhấp lại vào lưới thì khách theo ô', h._picked, ['KH-O', 'KH-TIM', 'KH-O']);
  h.ACTIONS.setCurrentCustomer({ pick: 'KH-TIM' });
  h.sheetLinkApplyContext(cellCtx('keyboardHint', 'KH-SUA'));
  h.sheetLinkApplyContext(cellCtx('', 'KH-O', 5));
  check(so, 'sửa mã trong ô hoặc đổi ô thì vẫn theo', h._picked.slice(-3), ['KH-TIM', 'KH-SUA', 'KH-O']);
}

module.exports = { chay: chay };
