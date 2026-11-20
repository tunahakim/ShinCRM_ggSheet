/** Hàng tiêu đề không phải khách: ô mã ở hàng 1 chứa chữ như `@CUS_MA_KH` nên không được báo "không tìm thấy khách @CUS_MA_KH". Hai nơi cùng luật: GAS `selectionCustomerCell` và Sidebar `sheetLinkIsHeaderRow`. */

const { section, check, ghiLoiNap } = require('../../lib/assert');
const { dungHopLienKet, batDauLienKet } = require('../../lib/sidebar/hop-lien-ket');
const { dungHop: dungGas, ghiO, TEP_NEN } = require('../../lib/dung-hop');

function dungHopLink(sheetName) {
  const h = dungHopLienKet(); batDauLienKet(h);
  h.SHEET_LINK_LAST_SHEET = sheetName;
  h.SHEET_LINK_READ_PLAN = { Customer: [{ valueAddressTemplate: 'A{row}' }], '!': [{ valueAddressTemplate: 'A{row}' }] };
  h.Store.hasCustomer = (id) => id === 'CUS-000001';
  h._misses = [];
  h.screenViewSetSelectionMiss = (miss) => { h._misses.push(miss); h.ScreenState.selectionMiss = miss; };
  h.callServer = () => new Promise(() => {});
  return h;
}
const doc = (address, value) => ({ token: 'Customer:@CUS_MA_KH', status: 'ok', matched: true, valueAddress: address, value });

async function chay(so) {
  section('Hàng tiêu đề — không phải khách, không lộ mã cột ra thông báo');
  let nen;
  try {
    nen = dungGas({ sheets: ['Customer'], tep: TEP_NEN.concat(['server/service/SelectionService.js']) });
    nen.book.insertSheet('Bang tu do').getRange(1, 1).setValue('@CUS_MA_KH');
  } catch (err) { return ghiLoiNap(so, 'nạp SelectionService cùng sheet Customer và sheet tự do', err); }
  ghiO(nen, 'Customer', 2, '@CUS_MA_KH', 'Mã khách');
  ghiO(nen, 'Customer', 4, '@CUS_MA_KH', 'CUS-000004');
  const gas = nen.hop;

  const o = (ten, hang) => gas.selectionCustomerCell({ sheet: nen.sheet(ten) }, { sheetName: ten, row: hang, col: 1 });
  check(so, 'GAS: ba hàng tiêu đề của sheet kho trả rỗng, hàng dữ liệu đầu tiên mới đọc ô mã',
    [1, 2, 3, 4].map((hang) => o('Customer', hang).value), ['', '', '', 'CUS-000004']);
  check(so, 'GAS: sheet xem tự do chỉ hàng 1 là tiêu đề', [o('Bang tu do', 1).read, o('Bang tu do', 1).value], [true, '']);

  const kho = dungHopLink('Customer');
  kho.sheetLinkApplyContext({ spreadsheetId: 's', sheetName: 'Customer', cellRef: 'A1', row: 1, col: 1, reads: [doc('A1', '@CUS_MA_KH')] });
  kho.sheetLinkApplyContext({ spreadsheetId: 's', sheetName: 'Customer', cellRef: 'A2', row: 2, col: 1, reads: [doc('A2', 'Mã khách')] });
  check(so, 'Sidebar: hàng mã cột (1) và hàng nhãn (2) đều báo hàng không có khách; không có thông báo mang chữ `@CUS_MA_KH`',
    [kho._misses, JSON.stringify(kho._misses).indexOf('@CUS_MA_KH') < 0], [[{ kind: 'empty' }], true]);

  const du = dungHopLink('Customer');
  du.sheetLinkApplyContext({ spreadsheetId: 's', sheetName: 'Customer', cellRef: 'A4', row: 4, col: 1, reads: [doc('A4', 'cus-999999')] });
  check(so, 'Sidebar: hàng dữ liệu đầu tiên (4) vẫn báo không tìm thấy đúng mã khách thật', du._misses, [{ kind: 'notFound', code: 'CUS-999999' }]);

  const tuDo = dungHopLink('Bang tu do');
  tuDo.sheetLinkApplyContext({ spreadsheetId: 's', sheetName: 'Bang tu do', cellRef: 'C1', row: 1, col: 3, readStatus: 'ok', rawHeaderRow: [{ address: 'C1', column: 3, value: '@CUS_MA_KH' }], reads: [doc('C1', '@CUS_MA_KH')] });
  check(so, 'Sidebar: sheet xem tự do hàng 1 cũng là tiêu đề', tuDo._misses, [{ kind: 'empty' }]);
}

module.exports = { chay };
