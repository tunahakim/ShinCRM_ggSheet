/** Họ popup phía ô gõ: `Combo` với nguồn khách (hộp tìm khách) và nguồn tại chỗ (ô danh mục), bộ gõ tiếng Việt, kết quả về muộn, lật lên gần đáy. */
const { taoHopCat } = require('../lib/load-gas');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { domGia } = require('../lib/dom-gia');
const { section, check, ghiLoiNap } = require('../lib/assert');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const KEY = (key, keyCode, extra) => Object.assign({ key, keyCode: keyCode || 0, preventDefault() { this.chan = true; } }, extra);
const POPUP_FILES = ['client/util/textNormalize.html', 'client/ui/popupList.html', 'client/ui/popupKeys.html', 'client/ui/popupFilter.html', 'client/ui/popupSource.html', 'client/ui/search.html', 'client/ui/combo.html'];
const CUSTOMERS = [
  { id: 'CUS-1', companyName: 'Công ty A', phone: '0901', province: 'Hà Nội' },
  { id: 'CUS-2', companyName: 'Công ty B' },
  { id: 'CUS-3', companyName: 'Công ty C', recordStatus: 'deleted' }
];

/** Khung có một ô combo: `vo` là thuộc tính của ô. */
function setup(attrs) {
  const dom = domGia();
  const proto = Object.getPrototypeOf(dom.root);
  proto.click = function () { dom.root.listeners.click({ target: this, preventDefault() {} }); };
  const focusMoves = [];
  const hop = napTheoSidebar(POPUP_FILES, taoHopCat({
    document: dom.document, window: dom.window, setTimeout, clearTimeout, Event: function Event() {},
    storeSearchTokens: (q) => String(q).split(/\s+/).filter(Boolean),
    Store: { searchCustomers: (q, n) => (String(q).indexOf('zzz') >= 0 ? [] : CUSTOMERS.slice(0, n)) },
    STORE_ACTIVE: 'active', STORE_DELETED: 'deleted',
    renderStandaloneOptions: (el) => JSON.parse(el.getAttribute('data-standalone-options')),
    inputsFocusNext: (el) => { focusMoves.push(el); },
    ScreenState: { screen: 'view' }, SCREEN_VIEW: 'view'
  }));
  hop.DISPATCH_ROOT_ID = 'sidebar-root';
  const panel = dom.document.createElement('div');
  panel.id = 'shin-search';
  const wrap = dom.document.createElement('div');
  wrap.className = 'shin-combo';
  const input = dom.document.createElement('input');
  input.className = 'shin-input';
  input.value = '';
  Object.keys(attrs).forEach((k) => input.setAttribute(k, attrs[k]));
  const popup = dom.document.createElement('div');
  popup.className = 'shin-popup-list';
  popup.hidden = true;
  wrap.appendChild(input);
  wrap.appendChild(popup);
  panel.appendChild(wrap);
  dom.root.appendChild(panel);
  const picked = [];
  hop.comboInstall();
  dom.root.addEventListener('click', (e) => {
    const row = e.target.closest ? e.target.closest('[data-action]') : null;
    if (row) { picked.push(row.getAttribute('data-pick')); }
  });
  const rows = () => popup.querySelectorAll('.shin-popup-item');
  const active = () => rows().map((r, i) => (r.classList.contains('is-active') ? i : -1)).filter((i) => i >= 0);
  const press = (k, code, extra) => { const e = KEY(k, code, extra); e.target = input; dom.root.listeners.keydown(e); return e; };
  const type = (chu) => { input.value = chu; dom.root.listeners.input({ target: input }); };
  return { dom, hop, panel, input, popup, picked, focusMoves, rows, active, press, type };
}

async function runCustomerSearch(so) {
  let scene;
  try { scene = setup({ id: 'shin-search-input', 'data-picker': 'customer', 'data-combo-go': 'setCurrentCustomer' }); } catch (err) { return ghiLoiNap(so, 'nạp họ popup cho hộp tìm khách', err); }
  const { dom, hop, panel, input, popup, picked, rows, active, press, type } = scene;
  hop.searchInstall();
  hop.searchOpen();
  dom.root.listeners.focusin({ target: input });
  check(so, 'mở hộp lần đầu (ô trống) không bung danh sách', popup.hidden, true);

  type('cong ty');
  const first = rows()[0];
  check(so, 'gõ chữ thì bung ba dòng nút role=option mang hành động mở khách, dòng đầu tự sáng',
    [popup.hidden, rows().length, rows().every((r) => r.tagName === 'BUTTON' && r.getAttribute('role') === 'option' && r.getAttribute('data-action') === 'setCurrentCustomer'), active()], [false, 3, true, [0]]);
  check(so, 'dòng khách dùng chung: nhãn là tên, dòng phụ "mã • SĐT • tỉnh", khách đã xóa gạch ngang',
    [first.querySelector('.shin-popup-label').textContent, first.querySelector('.shin-popup-meta').textContent, rows()[2].classList.contains('is-deleted')],
    ['Công ty A', 'CUS-1 • 0901 • Hà Nội', true]);

  press('ArrowDown', 40);
  check(so, 'mũi tên xuống sáng dòng kế', active(), [1]);
  press('ArrowUp', 38); press('ArrowUp', 38);
  check(so, 'mũi tên lên từ dòng đầu chạy vòng về dòng cuối', active(), [2]);
  const enterKey = press('Enter');
  check(so, 'Enter chọn dòng sáng bằng một cú click qua bộ phát, ẩn danh sách, giữ chữ và giữ hộp mở',
    [picked.slice(), enterKey.chan === true, popup.hidden, input.value, panel.hidden], [['CUS-3'], true, true, 'cong ty', false]);

  dom.root.listeners.click({ target: input });
  dom.root.listeners.click({ target: rows()[1] });
  check(so, 'bấm lại ô thì bung, bấm chuột vào dòng thì chọn khách đó và ẩn ngay', [picked.slice(), popup.hidden], [['CUS-3', 'CUS-2'], true]);

  press('ArrowDown', 40);
  check(so, 'mũi tên xuống khi danh sách đã ẩn thì bung lại', popup.hidden, false);
  press('Escape', 27);
  check(so, 'Esc lúc danh sách mở chỉ ẩn danh sách', [popup.hidden, panel.hidden, input.value], [true, false, 'cong ty']);
  press('Escape', 27);
  check(so, 'Esc lúc danh sách đã ẩn thì đóng hộp nhưng giữ chữ', [panel.hidden, input.value], [true, 'cong ty']);

  await wait(80);
  hop.searchOpen();
  let selectCount = 0;
  input.focus();
  input.select = () => { selectCount += 1; };
  dom.root.listeners.focusout({ target: input });
  dom.root.listeners.focusin({ target: input });
  await wait(260);
  check(so, 'mở lại hộp có chữ cũ: bung theo, chữ được bôi đen, hẹn giờ rời ô lần trước không ẩn nhầm', [popup.hidden, rows().length, selectCount], [false, 3, 1]);

  type('zzz');
  check(so, 'không khách nào khớp: danh sách mở với câu báo, không dòng nào sáng',
    [popup.hidden, rows().length, popup.querySelector('.shin-popup-hint').textContent], [false, 0, 'Không có khách nào khớp.']);
  press('Enter');
  check(so, 'Enter lúc không dòng nào sáng chỉ ẩn danh sách và không chọn ai', [picked.length, popup.hidden], [2, true]);

  // Bộ gõ tiếng Việt: giữa lúc ghép chữ không lọc, Enter chốt chữ không chọn dòng.
  type('cong');
  let filterCalls = 0;
  const realSource = hop.popupSourceCustomers;
  hop.popupSourceCustomers = (t, g) => { filterCalls += 1; return realSource(t, g); };
  dom.root.listeners.compositionstart({ target: input });
  input.value = 'cong tý';
  dom.root.listeners.input({ target: input, isComposing: true });
  dom.root.listeners.input({ target: input });
  const enterComposing = press('Enter', 229, { isComposing: true });
  check(so, 'bộ gõ: đang ghép chữ thì không lọc lại và Enter không chọn dòng', [filterCalls, picked.length, enterComposing.chan === true, popup.hidden], [0, 2, false, false]);
  dom.root.listeners.compositionend({ target: input });
  check(so, 'bộ gõ: chốt chữ xong thì lọc đúng một lần', filterCalls, 1);

  // Kết quả về muộn: lượt gõ cũ trả sau lượt mới thì không được đè.
  const pending = {};
  hop.popupSourceCustomers = (t) => new Promise((resolve) => { pending[t] = () => resolve({ items: [{ value: t, label: t }], more: false, note: '' }); });
  const older = hop.comboRefill(input, 'search');
  input.value = 'moi';
  const newer = hop.comboRefill(input, 'search');
  pending.moi(); await newer;
  pending['cong tý'](); await older;
  check(so, 'kết quả về muộn của lượt gõ cũ không đè kết quả lượt mới', rows().map((r) => r.textContent), ['moi']);
  hop.popupSourceCustomers = realSource;

  // Gần đáy khung thì lật lên.
  input.rect = { left: 10, top: 760, bottom: 790, right: 200 };
  type('cong');
  check(so, 'ô gần đáy khung: danh sách lật lên trên ô', [popup.classList.contains('is-up'), parseFloat(popup.style.top) < 760], [true, true]);
  input.rect = { left: 10, top: 20, bottom: 40, right: 200 };
  type('cong ty');
  check(so, 'ô ở trên: danh sách mở xuống', popup.classList.contains('is-up'), false);

  dom.root.listeners.focusout({ target: input });
  await wait(260);
  check(so, 'rời ô thì ẩn danh sách sau nhịp chờ', popup.hidden, true);
}

async function runCategory(so) {
  let scene;
  try {
    scene = setup({ 'data-standalone-select': '1', 'data-standalone-options': JSON.stringify([{ value: 'a', label: 'Mục A' }, { value: 'b', label: 'Mục B' }]) });
  } catch (err) { return ghiLoiNap(so, 'nạp họ popup cho ô danh mục', err); }
  const { dom, input, popup, focusMoves, rows, active, press } = scene;

  dom.root.listeners.focusin({ target: input });
  check(so, 'ô danh mục: con trỏ vào ô thì bung đủ danh sách, không dòng nào sáng',
    [popup.hidden, rows().length, active()], [false, 2, []]);
  const enterEmpty = press('Enter');
  check(so, 'ô danh mục: Enter lúc không dòng nào sáng chỉ ẩn và nhường phím cho bước nhảy ô',
    [popup.hidden, enterEmpty.chan === true, focusMoves.length], [true, false, 0]);

  press('ArrowDown', 40);
  press('ArrowDown', 40);
  const enterKey = press('Enter');
  check(so, 'ô danh mục: mũi tên rồi Enter điền nhãn, giữ giá trị ở data-value, ẩn và nhảy ô kế',
    [input.value, input.getAttribute('data-value'), popup.hidden, enterKey.chan === true, focusMoves.length], ['Mục A', 'a', true, true, 1]);

  dom.root.listeners.click({ target: input });
  press('ArrowDown', 40);
  const tabKey = press('Tab', 9);
  check(so, 'ô danh mục: Tab chọn dòng sáng rồi đi tiếp (một mục một lần bấm)',
    [input.value, tabKey.chan === true, popup.hidden, focusMoves.length], ['Mục B', true, true, 2]);

  dom.root.listeners.click({ target: input });
  check(so, 'ô danh mục: mở lại ô đã điền thì hiện cả danh sách, mục đang có lên đầu và sáng',
    [rows().map((r) => r.textContent), active()], [['Mục B', 'Mục A'], [0]]);
  dom.root.listeners.click({ target: rows()[1] });
  check(so, 'ô danh mục: bấm chuột vào dòng điền giá trị đó và ẩn', [input.value, popup.hidden], ['Mục A', true]);

  press('ArrowDown', 40);
  press('Escape', 27);
  check(so, 'ô danh mục: Esc chỉ ẩn danh sách', popup.hidden, true);
}

async function chay(so) {
  section('UI — họ popup phía ô gõ: hộp tìm khách và ô danh mục');
  await runCustomerSearch(so);
  await runCategory(so);
}

module.exports = { chay };
