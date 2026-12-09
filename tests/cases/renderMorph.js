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
  // Giá trị của ô nằm trong cây Block (kho trạng thái đổ vào lúc dựng), nên mỗi lần "GAS trả bản mới" là dựng lại cây với giá trị mới.
  const dung = (ten, ghi) => hop.screenBuild({
    entity: 'customer',
    header: { start: [{ icon: 'close', tooltip: 'Đóng', action: 'closeSidebar' }], end: [{ icon: 'close', tooltip: 'Tự sắp', action: 'toggleAutoRenderView', toggle: 'autoRenderView', id: 'nut-tu-sap' }] },
    body: [hop.Card({ id: 'the-khach', title: 'KHÁCH', elements: [
      hop.Field({ label: 'Tên', input: hop.Input({ bind: 'customer.companyName', id: 'o-ten', value: ten }) }),
      hop.Field({ label: 'Ghi chú', input: hop.Textarea({ bind: 'customer.note', id: 'o-ghi-chu', value: ghi }) })
    ] })],
    footer: []
  }, 'thu');
  const man = dung('Công ty A', 'cũ');

  hop.renderScreen(man, {});
  const o = doc.querySelector('[data-field="customer.companyName"]');
  const ghiChu = doc.querySelector('[data-field="customer.note"]');
  const nut = doc.getElementById('nut-tu-sap');
  o.focus(); o.value = 'Công ty An Bình'; o.setSelectionRange(8, 11);

  hop.renderScreen(dung('Công ty A (GAS)', 'mới từ GAS'), {});
  check(so, 'đang gõ trong ô, trạng thái GAS mới đến và vẽ lại cả màn: ô vẫn là ô cũ, giữ chữ, con trỏ và vùng bôi đen',
    [doc.querySelector('[data-field="customer.companyName"]') === o, o.value, o.selectionStart, o.selectionEnd, doc.activeElement === o],
    [true, 'Công ty An Bình', 8, 11, true]);
  check(so, 'ô khác không có con trỏ thì nhận giá trị mới từ trạng thái', ghiChu.value, 'mới từ GAS');

  nut.focus();
  hop.Prefs.autoRenderView = false;
  hop.renderScreen(dung('x', 'y'), {});
  check(so, 'nút đang có con trỏ vẫn được cập nhật trạng thái bật tắt (không bị bỏ qua như ô đang gõ)',
    [doc.getElementById('nut-tu-sap') === nut, nut.getAttribute('aria-pressed')], [true, 'false']);
  check(so, 'vẽ lại bỏ con trỏ khỏi nút (nút giữ con trỏ thì idiomorph không dời được, ghép nhầm thành nút chen vào trước)', doc.activeElement === nut, false);

  hop.renderTarget('the-khach');
  check(so, 'vẽ lại một card giữ thẻ ngoài và các ô bên trong', [doc.getElementById('the-khach').querySelector('[data-field="customer.note"]') === ghiChu], [true]);

  hop.renderScreen(hop.screenBuild({ entity: 'customer', body: [hop.Text('Màn khác')] }, 'khac'), {});
  check(so, 'vẽ màn khác thì ô cũ rời khỏi trang đúng cách, vùng thân chỉ còn màn mới',
    [o.isConnected, doc.querySelector('[data-field]'), doc._els['sidebar-body'].textContent], [false, null, 'Màn khác']);

  const giu = hop.Idiomorph;
  hop.Idiomorph = undefined;
  checkThrows(so, 'thiếu thư viện so khớp thì bộ vẽ ném lỗi rõ, không vẽ dở', () => hop.renderScreen(man, {}), 'idiomorph');
  hop.Idiomorph = giu;
}

module.exports = { chay };
