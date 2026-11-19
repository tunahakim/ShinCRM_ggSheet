/** Sidebar Đồng bộ FBM chỉ vẽ status GAS dựng: nút màn Chạy theo `actions`, icon ⟳ thanh công cụ theo `tone`, thanh tiến trình theo `progress`, câu kiểm liên kết theo `identityResult`, câu đăng nhập thử theo `message`; lỗi chưa tới GAS (cầu nối Extension) chỉ báo ở dòng báo và ghi Log, không vẽ status giả. */
const { section, check } = require('../../lib/assert');
const { taoSidebarDongBo } = require('../../lib/sidebar/bo-dong-bo');
const { statusGas, stateDangChay } = require('../../lib/fbm/status-gas');

const tam = () => new Promise((resolve) => setImmediate(resolve));

/** Sidebar đang ở màn `subscreen`, ghi lại thông báo `noticeSet` và lời gọi GAS. */
function dung(subscreen) {
  const { hop, dom, content } = taoSidebarDongBo();
  const notices = {}, calls = [];
  hop.noticeSet = (key, value) => { notices[key] = value; };
  hop.callServer = () => Promise.reject(new Error('Sidebar gọi thẳng callServer, phải đi qua fbmSyncCommand'));
  hop.fbmSyncCommand = (name, payload) => { calls.push([name, payload]); return Promise.resolve({ ok: true }); };
  hop.screenStateUiSet('subscreen', subscreen);
  hop.FBM_SYNC_CLIENT.statusReady = true;
  return { hop, dom, content, notices, calls };
}

/** Nút chạy của màn Chạy sau khi vẽ `status`: id, chữ, khóa. */
function nutChay(hop, dom, status) {
  hop.fbmSyncPaint(status);
  // Tìm trên cây DOM hiện tại: chỉ mục id của DOM giả không gỡ node đã thay.
  let nut = null;
  (function duyet(node) { (node.children || []).forEach((con) => { if (!nut && /^fbm-sync-(start|cancel)$/.test(con.id || '')) { nut = con; } duyet(con); }); })(dom.root);
  return nut ? [nut.id, nut.textContent, !!nut.disabled] : null;
}

/** Thêm vào DOM giả một nút `id` có classList (icon ⟳ của thanh công cụ, nút ⋮ của màn đồng bộ). */
function taoNut(dom, id) {
  const nut = dom.document.createElement('button');
  nut.id = id;
  nut.className = '';
  nut.classList = {
    add: (name) => { if (nut.className.split(/\s+/).indexOf(name) < 0) { nut.className = (nut.className + ' ' + name).trim(); } },
    remove: (name) => { nut.className = nut.className.split(/\s+/).filter((item) => item && item !== name).join(' '); }
  };
  dom.root.appendChild(nut);
  return nut;
}

function testIconTheoTone(so) {
  // Icon ⟳ (id `fbm-sync-menu`) theo `tone` GAS dựng: Sidebar không tự suy từ phase hay công tắc.
  const { hop, dom } = taoSidebarDongBo();
  // Schema thanh công cụ màn xem: chữ nhắc gốc của icon chỉ khai ở đây; icon ⟳ do bộ vẽ dựng thật trong vùng đầu.
  hop.UI_SCHEMA = { view: { header: { start: [], end: [{ id: 'fbm-sync-menu', icon: 'sync', tooltip: 'Đồng bộ FBM' }] } } };
  const veManXem = () => hop.renderScreen({ header: hop.screenHeader(hop.UI_SCHEMA.view.header, 'header'), body: [], footer: [], infoBar: false });
  const menu = taoNut(dom, 'fbm-sync-module-menu');
  // Tìm trên cây DOM hiện tại: chỉ mục id của DOM giả không gỡ node đã thay.
  const timIcon = () => { let ra = null; (function duyet(node) { (node.children || []).forEach((con) => { if (!ra && con.id === 'fbm-sync-menu') { ra = con; } duyet(con); }); })(dom.root); return ra; };
  const lop = (nut, ten) => String(nut.getAttribute('class') || '').split(/\s+/).indexOf(ten) >= 0;
  const quay = hop.uiSyncClass('shell', 'statusRunning'), loi = hop.uiSyncClass('shell', 'statusError');
  const t = stateDangChay().updatedAt;
  hop.screenStateGoView();
  veManXem();
  let icon = timIcon();
  hop.fbmSyncPaint(statusGas(stateDangChay(), { enabled: false }));
  icon = timIcon();
  check(so, 'công tắc tổng tắt thì tone off: icon không quay, nhãn không kèm trạng thái',
    [lop(icon, quay), icon.getAttribute('aria-label')],
    [false, 'Đồng bộ FBM']);
  hop.fbmSyncPaint(statusGas(stateDangChay({ updatedAt: t + 2 })));
  icon = timIcon();
  check(so, 'màn đồng bộ đóng mà status lượt đang chạy về (lượt nền, giữ phiên): icon ⟳ quay, nhãn kèm đang chạy; nút ⋮ không mang trạng thái',
    [lop(icon, quay), icon.getAttribute('aria-label'), menu.className, menu.getAttribute('aria-label')],
    [true, 'Đồng bộ FBM — đang chạy', '', null]);
  hop.fbmSyncToneTake('idle', t + 1);
  icon = timIcon();
  check(so, 'status cũ hơn status đang giữ (updatedAt nhỏ hơn) không đè đèn', lop(icon, quay), true);
  hop.fbmSyncPaint(statusGas({ phase: 'error', updatedAt: t + 3 }));
  icon = timIcon();
  check(so, 'lượt lỗi thì tone error: icon thôi quay và mang màu lỗi, nhãn kèm có lỗi',
    [lop(icon, quay), lop(icon, loi), icon.getAttribute('aria-label')],
    [false, true, 'Đồng bộ FBM — có lỗi']);
  // Thanh công cụ dựng lại cả cụm: node mới không có lớp; renderScreen gọi lại bộ tô từ ô tone đang giữ.
  hop.fbmSyncToneTake('running', t + 4);
  veManXem();
  const moi = timIcon();
  check(so, 'thanh công cụ dựng lại icon ⟳ mới: tô lại từ ô tone đang giữ, không cần chờ status mới', [lop(moi, quay), moi.getAttribute('aria-label')], [true, 'Đồng bộ FBM — đang chạy']);
}

/** Nút ⋮ mang giá trị lần bấm sau trên DOM: menu đóng bằng bấm ra ngoài thì vùng đầu phải vẽ lại, không thì lần bấm kế gửi lại "đóng" và phải bấm hai lần. */
function testMenuDongBangBamNgoai(so) {
  const { hop, dom } = dung('run');
  hop.fbmSyncPaint(statusGas({ phase: 'idle' }));
  const giaTriNut = () => { let ra = null; (function duyet(node) { (node.children || []).forEach((con) => { if (!ra && con.id === 'fbm-sync-module-menu') { ra = con; } duyet(con); }); })(dom.root); return ra.getAttribute('data-value'); };
  hop.fbmSyncSetValue('navOpen', giaTriNut());
  const moLan1 = hop.fbmSyncUiValue('navOpen');
  hop.PopupList.closeAll();
  const sauDong = hop.fbmSyncUiValue('navOpen');
  hop.fbmSyncSetValue('navOpen', giaTriNut());
  check(so, 'menu màn con đóng bằng bấm ra ngoài: một lần bấm ⋮ kế tiếp mở lại menu', [moLan1, sauDong, hop.fbmSyncUiValue('navOpen')], [true, false, true]);
}

async function chay(so) {
  section('FBM sync — Sidebar vẽ đúng status GAS dựng');
  const { hop, dom } = dung('run');
  const nhan = hop.FBM_SYNC_RUN_SCHEMA.action.labels;
  check(so, 'màn Chạy: nút theo actions.run GAS dựng (rảnh, lượt tay, đã bấm dừng, công tắc tổng tắt)', [
    nutChay(hop, dom, statusGas({ phase: 'idle' })),
    nutChay(hop, dom, statusGas(stateDangChay())),
    nutChay(hop, dom, statusGas(stateDangChay(), { stopFlag: { runId: 'r-1', verdict: 'cancelled' } })),
    nutChay(hop, dom, statusGas({ phase: 'idle' }, { enabled: false }))
  ], [
    ['fbm-sync-start', nhan.start, false], ['fbm-sync-cancel', nhan.cancel, false], ['fbm-sync-cancel', nhan.stopping, true], ['fbm-sync-start', nhan.start, true]
  ]);

  testIconTheoTone(so);
  testMenuDongBangBamNgoai(so);

  const thanh = hop.fbmSyncProgressData(statusGas(stateDangChay({ progress: { total: 10, done: 7 } })));
  check(so, 'thanh tiến trình đọc thẳng progress GAS dựng',
    [thanh.active, thanh.determinate, thanh.percent, thanh.label],
    [true, true, 70, 'Tiến trình: 7/10 (70%)']);

  // Kiểm liên kết: câu kết quả và các dòng mã chưa thấy là identityResult của GAS, Sidebar chỉ đặt vào thẻ Liên kết.
  const goc = dung('account');
  goc.hop.screenStateUiSet('accountNotices', { identity: { kind: 'warning', message: 'Câu GAS', lines: ['Dòng 1', 'Dòng 2'] } });
  const khoi = JSON.stringify(goc.hop.fbmSyncAccountNoticeBlocks('identity'));
  check(so, 'thẻ Liên kết vẽ câu GAS rồi đúng các dòng GAS trả, màn Tài khoản không còn thẻ kết quả thứ hai',
    [khoi.indexOf('Câu GAS') >= 0 && khoi.indexOf('Câu GAS') < khoi.indexOf('Dòng 1') && khoi.indexOf('Dòng 1') < khoi.indexOf('Dòng 2'), typeof goc.hop.fbmSyncIdentityResultBlocks, 'identityResult' in goc.hop.FBM_SYNC_ACCOUNT_SCHEMA.regions],
    [true, 'undefined', false]);
  const tk = dung('account');
  const theTk = [];
  tk.hop.fbmSyncSetAccountNotice = (area, tone, text, lines) => { theTk.push([area, tone, text].concat(lines === undefined ? [] : [lines])); };
  tk.hop.fbmSyncIdentityActionValues = () => ({ spreadsheetId: 's', userId: 'u', username: 'n', accountName: 'a' });
  tk.hop.fbmSyncRequireBridge = () => Promise.resolve(null);
  tk.hop.fbmSyncLoadIdentityStatus = () => Promise.resolve(null);
  const kiem = statusGas({ phase: 'done', scan: 'identity_check', metadata: { identityCheck: { total: 3, matched: 2, missing: 1, missingSample: [{ id: 'CUS-3', code: 'KH3', fbmId: 'FBM-3' }] } } });
  tk.hop.fbmSyncDrive = () => Promise.resolve({ ok: true, status: kiem });
  await tk.hop.fbmSyncCheckIdentity();
  check(so, 'kiểm liên kết: thẻ Liên kết hiện đúng tone và câu identityResult GAS dựng',
    theTk[theTk.length - 1],
    ['identity', kiem.identityResult.tone, kiem.identityResult.text, kiem.identityResult.lines]);

  // Đăng nhập thử: câu báo là message GAS ghi khi đóng lượt; thiếu message là lỗi hợp đồng, không thay chữ dự phòng.
  tk.hop.FBM_SYNC_CLIENT.loginStatus = { configured: true, credentialRef: 'cred-1' };
  tk.hop.fbmSyncConfigIsEditing = () => false;
  tk.hop.fbmSyncDrive = () => Promise.resolve({ ok: true, status: Object.assign(statusGas({ phase: 'done', scan: 'login_test' }), { message: 'Câu GAS báo đăng nhập.' }) });
  await tk.hop.fbmSyncTestLogin(null);
  const coCau = theTk[theTk.length - 1];
  tk.hop.fbmSyncDrive = () => Promise.resolve({ ok: true, status: Object.assign(statusGas({ phase: 'done', scan: 'login_test' }), { message: '' }) });
  await tk.hop.fbmSyncTestLogin(null); await tam();
  check(so, 'đăng nhập thử: thẻ hiện message GAS; GAS thiếu message thì báo lỗi hợp đồng và ghi Log, không có câu dự phòng', [
    coCau, theTk[theTk.length - 1][1], /GAS không trả câu báo/.test(tk.notices.fbmClient && tk.notices.fbmClient.line), tk.calls.some((c) => c[0] === 'client_error')
  ], [['login', 'success', 'Câu GAS báo đăng nhập.'], 'error', true, true]);

  // Cầu nối Extension chưa bắt tay: lỗi chưa tới GAS nên không có status mới; status GAS gần nhất giữ nguyên.
  const cn = dung('run');
  const gan = statusGas({ phase: 'idle' });
  cn.hop.FBM_SYNC_CLIENT.lastStatus = gan;
  cn.hop.fbmSyncWaitForBridge = () => Promise.resolve(false);
  cn.hop.sheetLinkExtensionAlive = () => false;
  const ve = [];
  cn.hop.fbmSyncPaint = (status) => { ve.push(status); };
  await cn.hop.fbmSyncRun('read'); await tam();
  check(so, 'Extension chưa bắt tay: không gọi GAS mở lượt, không vẽ status giả, lỗi ở dòng báo và ghi Log', [
    cn.calls.map((c) => c[0]), ve.filter((status) => status !== gan).length, cn.hop.FBM_SYNC_CLIENT.lastStatus === gan, /bắt tay từ Extension/.test(cn.notices.fbmClient && cn.notices.fbmClient.line)
  ], [['client_error'], 0, true, true]);
}

module.exports = { chay };
