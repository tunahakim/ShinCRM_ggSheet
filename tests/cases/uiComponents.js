/**
 * Component ghép của bảng đăng ký (`client/ui/uiComponents.html`) và phần lá của chúng (`client/ui/renderControls.html`): cây dựng ra theo đúng luật cây, lớp theo giá trị có luật CSS, giá trị lạ nổ lúc dựng, ô gắn kho mang `data-field` và tô lỗi theo kho.
 *
 * Đọc chính bảng: thêm một giá trị `tone`/`variant`/`level` mà quên viết CSS thì ca dưới đỏ ngay.
 */

const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { docTep } = require('../lib/load-gas');
const { lopCoLuat } = require('../lib/quet/lop-css');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');

/** Mọi node trong cây, phẳng, để đưa cho validator cây. */
function phang(node) {
  return [node].concat((Array.isArray(node.elements) ? node.elements : []).reduce((ra, con) => ra.concat(phang(con)), []));
}

/** Số vi phạm của từng luật cây trên một component. */
function viPham(hop, node) {
  const kq = hop.uiTreeViolations(phang(node));
  return Object.keys(kq).filter((luat) => kq[luat].length).map((luat) => luat + ': ' + kq[luat].length);
}

function chay(so) {
  section('Component ghép của bảng đăng ký — cây đúng luật, lớp theo giá trị, ô gắn kho');

  let hop;
  try {
    hop = napTheoSidebar(['client/util/valueText.html', 'client/ram/prefs.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/screenBuild.html', 'client/ui/icons.html', 'client/ui/renderEngine.html']);
  } catch (err) {
    return ghiLoiNap(so, 'nạp bảng đăng ký, component ghép và bộ vẽ', err);
  }

  const css = new Set(lopCoLuat(docTep('client/style/components.html') + docTep('client/style/frame.html')));
  const thieuCss = [];
  Object.keys(hop.UI_CATALOG).forEach((ten) => {
    const allowed = hop.UI_CATALOG[ten].allowedValues || {};
    Object.keys(allowed).forEach((khoa) => Object.keys(allowed[khoa]).forEach((gia) => {
      allowed[khoa][gia].split(' ').filter(Boolean).forEach((lop) => { if (!css.has(lop)) { thieuCss.push(ten + '.' + khoa + '=' + gia + ' → .' + lop); } });
    }));
  });
  check(so, 'mọi lớp theo giá trị (`tone`, `variant`, `level`, `kind`) của bảng có luật trong components.html', thieuCss, []);
  check(so, 'Steps: mọi tone của dòng Step trong bảng có dấu ở UI_STEP_MARKS', Object.keys(hop.UI_CATALOG.Step.allowedValues.tone).filter((t) => !hop.UI_STEP_MARKS[t]), []);

  const nut = () => hop.Button({ label: 'Lưu', action: 'saveProbe' });
  const mau = {
    HeaderRow: hop.HeaderRow({ title: 'Kết nối', actions: [nut()] }),
    ActionBar: hop.ActionBar([nut(), nut()]),
    KeyValue: hop.KeyValue({ items: [{ label: 'Máy', value: 'A' }, { label: 'Lần chạy', value: 3 }] }),
    ListItem: hop.ListItem({ lead: '01/02', title: 'Công ty A', body: 'Nội dung dài', lines: 3, foot: [hop.Text({ text: 'Người nhập: A', tone: 'muted' })], tone: 'muted', badges: [hop.Badge({ text: 'Đã xóa', tone: 'error' })], actions: [nut()] }),
    Steps: hop.Steps({ steps: [{ label: 'Đọc', tone: 'done' }, { label: 'Ghi', tone: 'running' }] }),
    Tabs: hop.Tabs({ tabs: [{ label: 'Chạy', value: 'run' }, { label: 'Cài đặt', value: 'settings' }], current: 'run', action: 'setTab', field: 'tab', elements: [hop.Text('nội dung')] }),
    Table: hop.Table({ columns: [{ label: 'Tên' }, { label: 'Số', number: true }], rows: [['A', 1], ['B', 2]] }),
    LogCard: hop.LogCard({ title: 'Kiểm tra', lines: [{ text: 'a' }, { text: 'b', tone: 'error' }, { text: 'c' }], limit: 2, pageAction: 'logPage' }),
    Field: hop.Field({ label: 'Mật khẩu', hint: 'Không lưu trên máy', input: hop.Input({ id: 'f-pass', bind: 'login.password', inputType: 'password' }) })
  };
  check(so, 'mọi component ghép dựng cây đúng luật cây (không Row trong Row, nhóm dòng chỉ chứa Row, ô có bind và id)',
    Object.keys(mau).filter((ten) => viPham(hop, mau[ten]).length).map((ten) => ten + ' — ' + viPham(hop, mau[ten]).join(', ')), []);
  const html = {};
  const loiVe = Object.keys(mau).map((ten) => { try { html[ten] = hop.renderNode(mau[ten], {}); return ''; } catch (e) { html[ten] = ''; return ten + ': ' + e.message; } }).filter(Boolean);
  check(so, 'mọi component ghép vẽ được thành HTML', loiVe, []);

  check(so, 'Tabs: thẻ đang chọn mang lớp is-current, bấm thẻ gửi action với pick là ô cần đổi và value là giá trị thẻ',
    [html.Tabs.indexOf('class="shin-b shin-tab is-current"') > 0, html.Tabs.indexOf('data-action="setTab"') > 0, html.Tabs.indexOf('data-pick="tab"') > 0, html.Tabs.indexOf('data-value="settings"') > 0], [true, true, true, true]);
  check(so, 'Table: cột số căn phải bằng lớp is-number, hàng đầu là hàng tiêu đề', [html.Table.split('is-number').length - 1, html.Table.indexOf('is-head') > 0], [3, true]);
  check(so, 'LogCard: quá `limit` dòng thì chia trang, nút trang trước khóa ở trang đầu',
    [html.LogCard.indexOf('>c<') < 0, /disabled data-pick="-1"/.test(html.LogCard), html.LogCard.indexOf('shin-card') > 0], [true, true, true]);
  checkThrows(so, 'LogCard nhiều trang mà thiếu pageAction thì nổ, không vẽ nút chết',
    () => hop.LogCard({ lines: [{ text: 'a' }, { text: 'b' }], limit: 1 }), 'thiếu `pageAction`');

  check(so, 'Field dạng ô: nhãn trỏ tới ô bằng for/id, ô mang data-field là bind, lời giải thích là ⓘ cạnh nhãn mang toàn văn, không còn chữ mờ dưới ô',
    [html.Field.indexOf('<label class="shin-b shin-form-label" for="f-pass">') >= 0, html.Field.indexOf('data-field="login.password"') > 0, html.Field.indexOf('type="password"') > 0, html.Field.indexOf('<span class="shin-hint" tabindex="0" role="note" aria-label="Không lưu trên máy">') > 0 && html.Field.indexOf('shin-hint-tip">Không lưu trên máy<') > 0, html.Field.indexOf('is-muted') < 0],
    [true, true, true, true, true]);
  const coLoi = hop.renderNode(mau.Field, { errors: { 'login.password': 'Sai mật khẩu.' } });
  check(so, 'Field dạng ô: kho có lỗi ở bind thì ô tô đỏ và hiện câu lỗi; kho hết lỗi thì cả hai tự mất',
    [coLoi.indexOf('shin-input-error') > 0, coLoi.indexOf('Sai mật khẩu.') > 0, html.Field.indexOf('shin-input-error') < 0], [true, true, true]);
  check(so, 'Field ngang dùng biến thể FieldInline của bảng',
    hop.Field({ label: 'Bật', horizontal: true, input: hop.Toggle({ id: 't', bind: 'm.on' }) }).component, 'FieldInline');
  const tieuDe = hop.renderNode(hop.HeaderRow({ title: 'Tiêu đề', hint: 'Mô tả nhóm' }), {});
  const theCard = hop.renderNode(hop.Card({ title: 'Thẻ', hint: 'Mô tả thẻ', elements: [] }), {});
  check(so, 'Title và Card nhận hint: ⓘ cạnh tiêu đề qua cùng một dấu, chữ tiêu đề không bị cắt cùng khung; không hint thì không có vỏ',
    [tieuDe.indexOf('shin-head-text">Tiêu đề<') > 0, tieuDe.indexOf('shin-hint-tip">Mô tả nhóm<') > 0, theCard.indexOf('shin-hint-tip">Mô tả thẻ<') > 0, hop.renderNode(hop.Card({ title: 'Thẻ', elements: [] }), {}).indexOf('shin-hint') < 0],
    [true, true, true, true]);
  checkThrows(so, 'Field nhận `input` không phải ô dựng sẵn thì nổ', () => hop.Field({ label: 'x', input: hop.Text('x') }), 'ô dựng sẵn');

  const toggle = hop.renderNode(hop.Toggle({ id: 't', bind: 'm.on', pressed: true }), {});
  check(so, 'Toggle có bind: nút aria-pressed, bấm gửi hành động chung toggleField với đường nháp và giá trị sau khi bấm',
    [toggle.indexOf('aria-pressed="true"') > 0, toggle.indexOf('data-value="false"') > 0, toggle.indexOf('data-action="toggleField"') > 0, toggle.indexOf('data-pick="m.on"') > 0, toggle.indexOf('data-field="m.on"') > 0], [true, true, true, true, true]);
  const lenh = hop.renderNode(hop.Toggle({ id: 't2', pressed: false, action: 'syncMaster', label: 'Tổng' }), {});
  check(so, 'Toggle công tắc lệnh: gửi lệnh của màn, không mang đường nháp', [lenh.indexOf('data-action="syncMaster"') > 0, lenh.indexOf('data-field') < 0], [true, true]);
  checkThrows(so, 'Toggle thiếu cả bind lẫn action thì nổ', () => hop.Toggle({ id: 't3' }), 'đúng một trong');
  checkThrows(so, 'Toggle khai cả bind lẫn action thì nổ', () => hop.Toggle({ id: 't4', bind: 'a.b', action: 'x' }), 'đúng một trong');
  const radio = hop.renderNode(hop.Check({ id: 'r', bind: 'm.k', kind: 'radio', group: 'g', value: 'a', pressed: true }), {});
  check(so, 'Check radio: thẻ input rỗng, đúng nhóm, đang chọn', [radio.indexOf('<input') === 0, radio.indexOf('</input>') < 0, radio.indexOf('name="g"') > 0, radio.indexOf(' checked') > 0], [true, true, true, true]);
  checkThrows(so, 'Check radio thiếu group thì nổ', () => hop.Check({ id: 'r', bind: 'm.k', kind: 'radio' }), 'cần `group`');
  checkThrows(so, 'Input kiểu lạ thì nổ, không lặng lẽ thành ô chữ', () => hop.renderNode(hop.Input({ id: 'i', bind: 'a.b', inputType: 'lạ' }), {}), 'inputType');
  checkThrows(so, 'ActionBar nhận con không phải nút hành động thì nổ', () => hop.ActionBar([hop.Badge({ text: 'x' })]), 'chỉ chứa nút hành động');
  const dongNhan = hop.renderNode(hop.ListItem({ title: 'A', badges: [hop.Badge({ text: 'Đã xóa', tone: 'error' })], actions: [nut()] }), {});
  check(so, 'ListItem: nhãn là ô riêng của dòng, ngoài ActionBar', [dongNhan.split('shin-l-x-end').length - 1, dongNhan.indexOf('shin-badge') < dongNhan.indexOf('data-action')], [1, true]);
  checkThrows(so, 'Badge tone lạ thì nổ lúc dựng', () => hop.Badge({ text: 'x', tone: 'red' }), 'tone = "red"');
  const tienTrinh = [hop.renderNode(hop.Progress({ value: 40 }), {}), hop.renderNode(hop.Progress(), {})];
  check(so, 'Progress `waiting`: vạch đầy chạy sáng', [hop.renderNode(hop.Progress({ tone: 'waiting' }), {}).indexOf('is-waiting') > 0], [true]);
  check(so, 'Textarea tone chosen/dimmed ra lớp sửa đổi', [hop.renderNode(hop.Textarea({ id: 'a', bind: 'fbm.conflict.x', tone: 'chosen' }), {}).indexOf('is-chosen') > 0, hop.renderNode(hop.Textarea({ id: 'b', bind: 'fbm.conflict.y', tone: 'dimmed' }), {}).indexOf('is-dimmed') > 0], [true, true]);
  check(so, 'Progress: có số thì vạch theo phần trăm, không số thì chạy vô định',
    [tienTrinh[0].indexOf('width: 40%') > 0, tienTrinh[1].indexOf('is-indeterminate') > 0], [true, true]);
}

module.exports = { chay };
