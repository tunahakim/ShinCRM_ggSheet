/**
 * Vẽ lại bằng so khớp (`renderMorph`): lý do bộ vẽ đổi khỏi gán `innerHTML` là để trạng thái GAS mới đến giữa lúc người dùng đang gõ không làm mất chữ, con trỏ, vùng bôi đen. Tài liệu 04 Phần 6.
 */

const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { dungHop } = require('../lib/dung-hop');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');
const { khungGia } = require('../lib/khung-gia');

function chay(so) {
  section('renderMorph — vẽ lại giữ ô đang gõ');

  let hop;
  try {
    hop = napTheoSidebar(['client/ram/screenState.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/screenBuild.html', 'client/ui/icons.html',
      'client/util/valueText.html', 'client/schema/schemaAccess.html', 'client/ui/renderEngine.html']);
    hop.Schema = hop.buildSchema(dungHop().hop.DATA_SCHEMA);
  } catch (err) {
    return ghiLoiNap(so, 'nạp renderEngine cùng bảng khai trường thật', err);
  }
  hop.Prefs = { autoRenderView: true };
  hop.SLOTS = {};
  const doc = khungGia(hop);
  const man = hop.screenBuild({
    entity: 'customer',
    header: { start: [{ icon: 'close', tooltip: 'Đóng', action: 'closeSidebar' }], end: [{ icon: 'close', tooltip: 'Tự sắp', action: 'toggleAutoRenderView', toggle: 'autoRenderView', id: 'nut-tu-sap' }] },
    body: [hop.Card({ id: 'the-khach', title: 'KHÁCH', elements: [hop.Field({ field: 'companyName' }), hop.Field({ field: 'note' })] })],
    footer: []
  }, 'thu');

  hop.renderScreen(man, { records: { customer: { companyName: 'Công ty A', note: 'cũ' } } });
  const o = doc.querySelector('[data-field="customer.companyName"]');
  const ghiChu = doc.querySelector('[data-field="customer.note"]');
  const nut = doc.getElementById('nut-tu-sap');
  o.focus(); o.value = 'Công ty An Bình'; o.setSelectionRange(8, 11);

  hop.renderScreen(man, { records: { customer: { companyName: 'Công ty A (GAS)', note: 'mới từ GAS' } } });
  check(so, 'đang gõ trong ô, trạng thái GAS mới đến và vẽ lại cả màn: ô vẫn là ô cũ, giữ chữ, con trỏ và vùng bôi đen',
    [doc.querySelector('[data-field="customer.companyName"]') === o, o.value, o.selectionStart, o.selectionEnd, doc.activeElement === o],
    [true, 'Công ty An Bình', 8, 11, true]);
  check(so, 'ô khác không có con trỏ thì nhận giá trị mới từ trạng thái', ghiChu.value, 'mới từ GAS');

  nut.focus();
  hop.Prefs.autoRenderView = false;
  hop.renderScreen(man, { records: { customer: { companyName: 'x', note: 'y' } } });
  check(so, 'nút đang có con trỏ vẫn được cập nhật trạng thái bật tắt (không bị bỏ qua như ô đang gõ)',
    [doc.getElementById('nut-tu-sap') === nut, nut.getAttribute('aria-pressed')], [true, 'false']);

  hop.renderTarget('the-khach');
  check(so, 'vẽ lại một card giữ thẻ ngoài và các ô bên trong', [doc.getElementById('the-khach').querySelector('[data-field="customer.note"]') === ghiChu], [true]);

  hop.renderScreen(hop.screenBuild({ entity: 'customer', body: [hop.Text('Màn khác')] }, 'khac'), {});
  check(so, 'vẽ màn khác thì ô cũ rời khỏi trang đúng cách, vùng thân chỉ còn màn mới',
    [o.isConnected, doc.querySelector('[data-field]'), doc._els['sidebar-body'].textContent], [false, null, 'Màn khác']);

  const giu = hop.Idiomorph;
  hop.Idiomorph = undefined;
  checkThrows(so, 'thiếu thư viện so khớp thì bộ vẽ ném lỗi rõ, không vẽ dở', () => hop.renderScreen(man, { records: {} }), 'idiomorph');
  hop.Idiomorph = giu;
}

module.exports = { chay };
