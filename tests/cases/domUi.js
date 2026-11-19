/** Ba đường UI có DOM riêng: phát click, menu nổi và khối thu gọn. */

const fs = require('fs');
const path = require('path');
const { taoHopCat, GAS_DIR } = require('../lib/load-gas');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { domGia } = require('../lib/dom-gia');
const { section, check, ghiLoiNap } = require('../lib/assert');

function dungCanh() {
  const dom = domGia();
  const progress = dom.document.createElement('div');
  progress.id = 'sidebar-progress';
  progress.rect = { left: 0, top: 50, bottom: 53, right: 300 };
  dom.root.appendChild(progress);
  const overlay = dom.document.createElement('div');
  overlay.id = 'shin-busy-overlay';
  overlay.hidden = true;
  const notice = dom.document.createElement('div');
  notice.id = 'shin-busy-notice';
  notice.hidden = true;
  notice.rect = { left: 0, top: 53, bottom: 81, right: 300 };
  dom.root.appendChild(notice);
  dom.document.body.appendChild(overlay);
  const hop = napTheoSidebar(['client/ui/progress.html', 'client/ui/popupList.html', 'client/ui/popupKeys.html', 'client/ui/popupSource.html', 'client/ui/dispatch.html', 'client/ui/menu.html', 'client/ui/collapse.html'], taoHopCat({ document: dom.document, window: dom.window, RENDER_REGIONS: { body: 'sidebar-body' } }));
  hop._alerts = [];
  hop.alert = (message) => { hop._alerts.push(String(message)); };
  hop.console = { error: () => {} };
  return { hop, dom, overlay, notice, progress };
}

async function chay(so) {
  section('DOM UI — phát click, menu và thu gọn dùng đúng vùng DOM');

  let canh;
  try { canh = dungCanh(); } catch (err) { return ghiLoiNap(so, 'nạp ba tệp UI DOM', err); }
  const { hop, dom, overlay, notice, progress } = canh;
  const menuCloseReal = hop.menuClose;

  hop.progressBegin();
  check(so, 'progress chỉ bật lớp chạy khi có lời gọi đang chờ', progress.classList.contains('is-running'), true);
  hop.progressEnd();
  check(so, 'progress bỏ lớp chạy khi không còn lời gọi', progress.classList.contains('is-running'), false);

  const nut = dom.document.createElement('button');
  nut.setAttribute('data-action', 'save');
  nut.setAttribute('data-pick', 'CUS-000001');
  nut.setAttribute('data-value', 'all');
  dom.root.appendChild(nut);
  check(so, 'dispatchPayload giữ đúng pick/value và đổi thuộc tính vắng thành hình dạng hợp đồng',
    [hop.dispatchPayload(nut), hop.dispatchPayload(dom.document.createElement('button'))],
    [{ pick: 'CUS-000001', value: 'all' }, { pick: '', value: undefined }]);

  const nhan = dom.document.createElement('span');
  nhan.className = 'shin-btn-label';
  nhan.textContent = 'Lưu';
  const nutBan = dom.document.createElement('button');
  nutBan.setAttribute('data-busy', 'Đang lưu…');
  nutBan.appendChild(nhan);
  const moKhoa = hop.dispatchBusy(nutBan);
  check(so, 'dispatchBusy khóa nút và chỉ đổi nhãn, không làm mất phần tử con',
    [nutBan.disabled, nhan.textContent, nutBan.children.length], [true, 'Đang lưu…', 1]);
  moKhoa();
  check(so, 'dispatchBusy khôi phục đúng trạng thái sau khi xong', [nutBan.disabled, nhan.textContent], [false, 'Lưu']);

  const moToanBo = hop.sidebarBusyBegin('Đang lưu khách hàng…', { block: true });
  const moLong = hop.sidebarBusyBegin('Đang đồng bộ dữ liệu…', { block: true });
  check(so, 'trạng thái bận lồng nhau khóa toàn gốc, đẩy lời báo vào luồng và phủ từ dưới lời báo',
    [dom.root.getAttribute('inert'), dom.root.getAttribute('aria-busy'), overlay.hidden, notice.hidden, notice.textContent, overlay.style.top],
    ['', 'true', false, false, 'Đang đồng bộ dữ liệu…', '81px']);
  moLong();
  check(so, 'xong việc lồng chỉ trở về lời báo trước, chưa mở sidebar sớm',
    [dom.root.hasAttribute('inert'), overlay.hidden, notice.textContent], [true, false, 'Đang lưu khách hàng…']);
  moToanBo();
  check(so, 'xong hết mới mở tương tác và ẩn lớp loading',
    [dom.root.hasAttribute('inert'), dom.root.getAttribute('aria-busy'), overlay.hidden, notice.hidden], [false, 'false', true, true]);

  const noticeOnly = hop.sidebarBusyBegin('Đang kiểm tra…', { block: false });
  check(so, 'cùng component có thể chỉ hiện thông báo mà không khóa nội dung',
    [dom.root.hasAttribute('inert'), overlay.hidden, notice.hidden, notice.textContent], [false, true, false, 'Đang kiểm tra…']);
  noticeOnly();
  const blockOnly = hop.sidebarBusyBegin('', { block: true });
  check(so, 'cùng component có thể chỉ khóa dưới thanh loading mà không dựng dòng thông báo',
    [dom.root.hasAttribute('inert'), overlay.hidden, notice.hidden, overlay.style.top], [true, false, true, '53px']);
  blockOnly();
  let thieuKhaiBao = '';
  try { hop.sidebarBusyBegin('Đang lưu…'); } catch (err) { thieuKhaiBao = err.message; }
  check(so, 'không khai báo block thì ném lỗi chứ không tự chọn khóa hay không, và không để lại trạng thái bận',
    [thieuKhaiBao.indexOf('block') >= 0, dom.root.hasAttribute('inert'), hop.sidebarBusyActive()], [true, false, false]);

  const focus = dom.document.createElement('input');
  focus.id = 'o-can-focus';
  dom.root.appendChild(focus);
  const after = [];
  hop.inputsGrowAll = () => after.push('inputs');
  hop.collapseScan = () => after.push('collapse');
  hop.searchSyncScreen = () => after.push('search');
  hop.menuClose = () => { after.push('menu-close'); return null; };
  hop.ACTIONS = { save: (payload) => Promise.resolve({ focusId: 'o-can-focus', payload }) };
  await hop.dispatchRun('save', { pick: 'CUS-000001' }, nut);
  check(so, 'dispatchRun gọi hành động bất đồng bộ, dọn ba hậu kỳ và đặt con trỏ',
    [focus.focused, after, nut.disabled, hop._alerts], [true, ['inputs', 'collapse', 'search'], false, []]);

  hop.menuClose = menuCloseReal;
  hop.RENDER_INDEX = { menus: { 'menu-1': [
    { label: 'Tự động', action: 'toggleAutoRenderView', toggle: true },
    { label: 'Tất cả', action: 'setActivityView', value: 'all' }
  ] } };
  hop.Prefs = { autoRenderView: true, activityView: 'active' };
  const bodyRegion = dom.document.createElement('div');
  bodyRegion.id = 'sidebar-body';
  bodyRegion.rect = { left: 0, top: 130, bottom: 800, right: 300 };
  dom.root.appendChild(bodyRegion);
  const nutMenu = dom.document.createElement('button');
  nutMenu.setAttribute('data-menu', 'menu-1');
  nutMenu.rect = { left: 280, top: 20, bottom: 40, right: 300 };
  dom.root.appendChild(nutMenu);
  const lop = hop.menuOpen(nutMenu);
  check(so, 'menuOpen dựng đúng hai mục, đánh dấu công tắc và giữ menu trong cửa sổ',
    [lop.hidden, lop.children.length, lop.children[0].textContent, lop.children[0].getAttribute('aria-checked'), nutMenu.getAttribute('aria-expanded'), lop.style.position, lop.classList.contains('is-body-popup'), lop.style.left, lop.style.top],
    [false, 2, '✓Tự động', 'true', 'true', 'fixed', false, '196px', '44px']);
  nutMenu.rect = { left: 280, top: 200, bottom: 220, right: 300 };
  hop.PopupList.place(lop, nutMenu, { region: bodyRegion });
  check(so, 'PopupList bám theo vị trí mới của trigger',
    [lop.style.left, lop.style.top],
    ['196px', '224px']);
  hop.menuToggle(nutMenu);
  check(so, 'bấm lại nút menu đang mở thì đóng và dọn mục con',
    [lop.hidden, lop.children.length, nutMenu.getAttribute('aria-expanded')],
    [true, 0, 'false']);
  check(so, 'menuInstall chỉ gắn một tai nghe Escape', [hop.menuInstall(), hop.menuInstall()], [true, false]);

  const bodyMenu = dom.document.createElement('button');
  bodyMenu.setAttribute('data-menu', 'menu-1');
  bodyMenu.rect = { left: 180, top: 300, bottom: 320, right: 280 };
  bodyRegion.appendChild(bodyMenu);
  const bodyLop = hop.menuOpen(bodyMenu);
  check(so, 'menu trong body nằm cùng lớp cuộn và dùng tọa độ tuyệt đối',
    [bodyLop.parentNode === bodyRegion, bodyLop.style.position, bodyLop.classList.contains('is-body-popup')],
    [true, 'absolute', true]);
  hop.menuClose();

  const scrollAnchor = dom.document.createElement('button');
  scrollAnchor.rect = { left: 20, top: 200, bottom: 220, right: 120 };
  bodyRegion.appendChild(scrollAnchor);
  const scrollPopup = dom.document.createElement('div');
  scrollPopup.className = 'shin-popup-list';
  scrollPopup.rect = { left: 20, top: 224, bottom: 304, right: 120 };
  scrollPopup.offsetHeight = 80;
  scrollPopup.offsetWidth = 100;
  scrollPopup.hidden = true;
  bodyRegion.appendChild(scrollPopup);
  hop.PopupList.show(scrollPopup, scrollAnchor, { region: bodyRegion, minHeight: 0, maxHeight: 200 });
  const popupTopBeforeScroll = scrollPopup.style.top;
  bodyRegion.scrollTop = 100;
  scrollAnchor.rect = { left: 20, top: 100, bottom: 120, right: 120 };
  dom.document.listeners.scroll({ target: bodyRegion });
  check(so, 'PopupList cuộn cùng trigger trong cùng lớp body',
    [popupTopBeforeScroll, scrollPopup.style.top],
    ['94px', '94px']);
  bodyRegion.scrollTop = 0;
  scrollAnchor.rect = { left: 20, top: 300, bottom: 320, right: 120 };
  dom.document.listeners.scroll({ target: bodyRegion });
  check(so, 'PopupList giữ tọa độ trong vùng body khi sidebar cuộn',
    [popupTopBeforeScroll, scrollPopup.style.top, scrollPopup.hidden],
    ['94px', '194px', false]);
  scrollAnchor.rect = { left: 20, top: 900, bottom: 920, right: 120 };
  dom.document.listeners.scroll({ target: bodyRegion });
  check(so, 'PopupList không kẹp vào mép dưới khi trigger rời vùng cuộn',
    [scrollPopup.hidden, scrollPopup.style.top],
    [false, '686px']);
  scrollAnchor.rect = { left: 20, top: -50, bottom: -30, right: 120 };
  dom.document.listeners.scroll({ target: bodyRegion });
  check(so, 'PopupList không kẹp vào mép trên khi trigger rời vùng cuộn',
    [scrollPopup.hidden, scrollPopup.style.top],
    [false, '-156px']);

  const holder = dom.document.createElement('div');
  const khoi = dom.document.createElement('div');
  khoi.setAttribute('data-collapse', '3');
  khoi.setAttribute('style', 'overflow: hidden; max-height: 40px');
  khoi.clientHeight = 40;
  khoi.scrollHeight = 100;
  holder.appendChild(khoi);
  dom.root.appendChild(holder);
  check(so, 'collapseApply hiện đúng một nút Xem thêm khi nội dung tràn',
    [hop.collapseApply(khoi), holder.children.length, holder.children[1].textContent], ['closed', 2, 'Xem thêm']);
  hop.collapseToggle(holder.children[1]);
  check(so, 'mở khối tràn thì hiện hai nút Thu gọn và đánh dấu đang mở',
    [khoi.getAttribute('data-collapse-open'), holder.children.length, holder.children[0].textContent, holder.children[2].textContent], ['1', 3, 'Thu gọn', 'Thu gọn']);
  hop.collapseToggle(holder.children[0]);
  check(so, 'đóng lại khối tràn thì trở về một nút Xem thêm',
    [khoi.hasAttribute('data-collapse-open'), holder.children.length, holder.children[1].textContent], [false, 2, 'Xem thêm']);

  const vua = dom.document.createElement('div');
  const vuaNoi = dom.document.createElement('div');
  vuaNoi.setAttribute('data-collapse', '3');
  vuaNoi.clientHeight = 40;
  vuaNoi.scrollHeight = 40;
  vua.appendChild(vuaNoi);
  dom.root.appendChild(vua);
  check(so, 'collapseApply không hiện nút khi nội dung vừa khung',
    [hop.collapseApply(vuaNoi), vua.children.length],
    ['fit', 1]);
}

/** Đối số của mỗi lời gọi `ten(` trong tệp; đếm ngoặc để lấy trọn lời gọi nhiều dòng. */
function loiGoiTrongTep(text, ten) {
  const ketQua = [];
  const re = new RegExp('(?<![\\w.]|function )' + ten + '\\(', 'g');
  let m;
  while ((m = re.exec(text))) {
    let sau = 0;
    let i = m.index + m[0].length - 1;
    for (; i < text.length; i += 1) {
      if (text[i] === '(') { sau += 1; }
      else if (text[i] === ')') { sau -= 1; if (sau === 0) { break; } }
    }
    ketQua.push(text.slice(m.index, i + 1));
  }
  return ketQua;
}

/** Mỗi chỗ gọi trạng thái bận tự quyết khóa hay không; mặc định nào cũng có lúc quyết sai thay người gọi. */
function chayKhaiBaoKhoa(so) {
  section('Trạng thái bận — mọi chỗ gọi khai báo khóa');
  const clientDir = path.join(GAS_DIR, 'client');
  const tep = [];
  (function duyet(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((muc) => {
      const day = path.join(dir, muc.name);
      if (muc.isDirectory()) { duyet(day); } else if (muc.name.endsWith('.html')) { tep.push(day); }
    });
  })(clientDir);
  const thieu = [];
  const goi = {};
  tep.forEach((day) => {
    const text = fs.readFileSync(day, 'utf8');
    const ten = path.relative(clientDir, day).split(path.sep).join('/');
    ['sidebarBusyRun', 'sidebarBusyBegin'].forEach((ham) => {
      loiGoiTrongTep(text, ham).forEach((call) => {
        if (ten === 'ui/progress.html' && call === 'sidebarBusyBegin(message, options)') { return; }
        (goi[ten] = goi[ten] || []).push(call);
        if (!/\bblock\s*:/.test(call)) { thieu.push(ten + ': ' + call.slice(0, 80)); }
      });
    });
  });
  check(so, 'mọi lời gọi sidebarBusyRun/sidebarBusyBegin trong client khai báo block',
    [thieu, Object.keys(goi).length >= 5],
    [[], true]);
  const veView = (goi['link/sheetLink.html'] || []).filter((call) => /sidebarBusyRun\(message, run,/.test(call));
  check(so, 'tự vẽ sheet quản trị theo quyết định lời hỏi không khóa Sidebar (chỉ ghi ra Sheet)',
    veView.map((call) => /block:\s*false/.test(call)),
    [true]);
}

module.exports = { chay: async (so) => { await chay(so); chayKhaiBaoKhoa(so); } };
