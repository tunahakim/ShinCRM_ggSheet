/** Nút của màn Chạy đồng bộ: Bắt đầu, Dừng, Đặt lại, Hủy phiên cũ, Chấp thuận. Sidebar gửi lệnh, vẽ status GAS trả về và báo lỗi; không giữ cờ chạy hay dừng riêng. */
const { taoSidebarDongBo, dongBao } = require('../../lib/sidebar/bo-dong-bo');
const { section, check, ghiLoiNap } = require('../../lib/assert');
const { statusGas, stateDangChay } = require('../../lib/fbm/status-gas');
const { bamNut, nutLenh, choVong } = require('../../lib/sidebar/hanh-trinh');
/** Sidebar chỉ được gọi GAS qua `fbmSyncCommand`; gọi thẳng `callServer` là lỗi. */
const CAM_GOI_THANG = () => Promise.reject(new Error('Sidebar gọi thẳng callServer, phải đi qua fbmSyncCommand'));

/** Sidebar đã có status đầu tiên, kho dòng báo thật đủ để thấy lời báo, Extension trả lời mã máy và nhận lượt. */
function taoBo() {
  const bo = taoSidebarDongBo();
  const { hop } = bo;
  hop.fbmSyncExtensionRpc = (action) => Promise.resolve(action === 'CRM_FBM_MACHINE_ID' ? { machineId: 'may-A' } : { accepted: true });
  return bo;
}


async function testChayGuiGoi(so) {
  const { hop } = taoBo();
  const guis = [], ve = [];
  hop.fbmSyncDrive = (command, payload) => { guis.push([payload.mode, payload.pack, command, payload.kind]); return Promise.resolve({ ok: true, status: statusGas({ phase: 'done' }) }); };
  hop.fbmSyncPaint = (status) => { ve.push(status); };
  hop.screenStateOpenSync();
  hop.fbmSyncRunChoiceSet('pack', 'deep');
  await hop.fbmSyncRun('write');
  await hop.fbmSyncRun('push');
  check(so, 'Bắt đầu đồng bộ gửi Mức quét đã chọn cho Hai chiều, gửi rỗng cho Đẩy, và vẽ status GAS trả về',
    [guis, ve.length],
    [[['write', 'deep', 'start', 'sync'], ['push', '', 'start', 'sync']], 2]);
  hop.FBM_SYNC_CLIENT.statusReady = false;
  const chuaSan = await hop.fbmSyncRun('read');
  check(so, 'status đầu tiên chưa về thì bấm chạy không gửi gì', [chuaSan, guis.length], [null, 2]);
}

async function testChayLoi(so) {
  // GAS từ chối mở lượt hoặc lượt kết thúc lỗi: status GAS được vẽ, câu báo là chữ của GAS; không ghi thêm Log vì lỗi là của GAS. Lỗi chưa tới GAS (thiếu status) thì báo và ghi Log.
  const { hop } = taoBo();
  const ve = [], log = [];
  hop.fbmSyncPaint = (status) => { ve.push(status.phase); };
  hop.callServer = CAM_GOI_THANG; hop.fbmSyncCommand = (name, payload) => { log.push(name === 'client_error' ? [name, payload.action] : name); return Promise.resolve({ ok: true }); };
  hop.fbmSyncDrive = () => Promise.resolve({ ok: false, code: 'FBM_TAB_NOT_FOUND', error: 'Không thấy tab FBM', status: statusGas({ phase: 'error', lastError: 'Không thấy tab FBM' }) });
  await hop.fbmSyncRun('read');
  check(so, 'GAS từ chối mở lượt: vẽ status lỗi của GAS và hiện chữ GAS ở dòng báo, không ghi Log thêm',
    [ve, dongBao(hop), log],
    [['error'], ['fbmClient:Không thấy tab FBM'], []]);
  hop.fbmSyncDrive = () => Promise.resolve({ ok: false, code: 'X' });
  await hop.fbmSyncRun('read');
  check(so, 'kết quả không kèm status là hợp đồng GAS sai: báo lỗi và ghi Log, không kết thúc im lặng',
    [dongBao(hop), log],
    [['fbmClient:GAS không trả kết quả đồng bộ.'], [['client_error', 'sync_run']]]);
}

async function testDung(so) {
  const { hop } = taoBo();
  const rpc = [], ve = [];
  hop.fbmSyncExtensionRpc = (action, fields) => { rpc.push([action, fields]); return Promise.resolve({}); };
  hop.fbmSyncPaint = (status) => { ve.push(status.phase); };
  let ketChoLuot = null;
  hop.FBM_SYNC_CLIENT.runWaiter = { runId: 'run-dang-chay', resolve: (value) => { ketChoLuot = value; }, reject: () => {}, timer: null };
  hop.callServer = CAM_GOI_THANG; hop.fbmSyncCommand = () => Promise.resolve({ ok: true, status: statusGas({ phase: 'paused', message: 'Đã dừng phiên đồng bộ.' }) });
  await hop.fbmSyncCancel();
  check(so, 'Dừng báo Extension cắt lô qua cổng RPC duy nhất; GAS đóng được lượt thì kết thúc chỗ chờ bằng status GAS, không chờ response lô đang bay',
    [rpc.map((item) => [item[0], item[1]]), hop.FBM_SYNC_CLIENT.runWaiter, ketChoLuot && ketChoLuot.ok, ketChoLuot && ketChoLuot.status.phase, ve], [[['CRM_FBM_CANCEL', {}]], null, true, 'paused', ['paused']]);

  const cho = { runId: 'run-2', resolve: () => { throw new Error('không được kết thúc chỗ chờ'); }, reject: () => {}, timer: null };
  hop.FBM_SYNC_CLIENT.runWaiter = cho;
  hop.callServer = CAM_GOI_THANG; hop.fbmSyncCommand = () => Promise.resolve({ ok: true, code: 'SYNC_STOP_PENDING', status: statusGas(stateDangChay({ runId: 'run-2' }), { stopFlag: { runId: 'run-2', verdict: 'cancelled' } }) });
  const khiCho = await hop.fbmSyncCancel();
  check(so, 'SYNC_STOP_PENDING có chỗ chờ: vẽ status GAS (nút Đang dừng theo `actions.run`), giữ chỗ chờ để status đóng lượt về qua relay',
    [khiCho.actions.run, hop.FBM_SYNC_CLIENT.runWaiter === cho],
    ['stopping', true]);

  hop.FBM_SYNC_CLIENT.runWaiter = null;
  hop.callServer = CAM_GOI_THANG; hop.fbmSyncCommand = (name) => (name === 'cancel' ? Promise.reject(new Error('GAS_TEST_FAILURE')) : Promise.resolve({ ok: true }));
  await hop.fbmSyncCancel();
  check(so, 'Dừng thất bại vẫn hiện lỗi ở dòng báo', dongBao(hop), ['fbmClient:GAS_TEST_FAILURE']);

  const { hop: banHop } = taoBo();
  const banVe = [];
  banHop.fbmSyncExtensionRpc = () => Promise.resolve({});
  banHop.fbmSyncPaint = (status) => { banVe.push(status.actions.run); };
  banHop.callServer = CAM_GOI_THANG; banHop.fbmSyncCommand = (name) => (name === 'cancel' ? Promise.resolve({ ok: false, code: 'SYNC_STOP_BUSY', message: 'GAS đang bận; bấm Dừng lại sau ít giây.', status: statusGas(stateDangChay({ runId: 'run-ket' })) }) : Promise.resolve({ ok: true }));
  await banHop.fbmSyncCancel();
  check(so, 'GAS không dừng được lượt kẹt (SYNC_STOP_BUSY): vẽ status GAS trả (nút vẫn là Dừng) rồi hiện câu GAS ở dòng báo, không im lặng', [banVe, dongBao(banHop)], [['cancel'], ['fbmClient:GAS đang bận; bấm Dừng lại sau ít giây.']]);
}

async function testDatLaiVaHuyPhien(so) {
  const { hop } = taoBo();
  const calls = [], ve = [];
  hop.fbmSyncPaint = (status) => { ve.push(status.phase); };
  hop.callServer = CAM_GOI_THANG; hop.fbmSyncCommand = (name) => { calls.push(name); return Promise.resolve({ ok: true, status: statusGas({ phase: 'idle' }) }); };
  hop.dialogConfirm = () => Promise.resolve(false);
  await hop.fbmSyncResetState();
  hop.dialogConfirm = () => Promise.resolve(true);
  await hop.fbmSyncResetState();
  check(so, 'FBM-044: bấm Quay lại ở hộp xác nhận không gọi GAS; bấm Đặt lại mới gọi lệnh reset_state và vẽ status GAS trả về',
    [calls, ve],
    [['reset_state'], ['idle']]);

  calls.length = 0;
  hop.fbmSyncDrive = (command, payload) => { calls.push('drive:' + payload.kind); return Promise.resolve({ ok: true, code: 'LOGIN_OK', status: statusGas({ phase: 'done', message: 'Đã hủy phiên cũ' }) }); };
  hop.fbmSyncRun = (mode) => { calls.push('run:' + mode); return Promise.resolve(null); };
  hop.dialogConfirm = () => Promise.resolve(false);
  await hop.fbmSyncForceLogin();
  hop.dialogConfirm = () => Promise.resolve(true);
  await hop.fbmSyncForceLogin();
  check(so, 'FBM-057: bấm Quay lại không gọi GAS; xác nhận mới gửi login_force; xong thì Sidebar không tự mở lượt đồng bộ (GAS quyết có mở lại lượt bị chặn hay không)',
    calls,
    ['drive:login_force']);

  const log = [];
  const that = taoBo().hop;
  that.callServer = CAM_GOI_THANG; that.fbmSyncCommand = (name, payload) => { log.push(name === 'client_error' ? 'log:' + payload.action : name); return Promise.resolve({ ok: false, code: 'LOGIN_FORCE_NOT_OFFERED', message: 'không mở' }); };
  that.dialogConfirm = () => Promise.resolve(true);
  await that.fbmSyncForceLogin();
  check(so, 'GAS từ chối hủy phiên cũ mà không kèm status: báo lỗi và ghi Log việc force_login',
    [log, dongBao(that)],
    [['start', 'log:force_login'], ['fbmClient:không mở']]);

  const gas = taoBo().hop, logGas = [];
  gas.callServer = CAM_GOI_THANG; gas.fbmSyncCommand = (name) => { logGas.push(name); return Promise.resolve({}); };
  gas.dialogConfirm = () => Promise.resolve(true);
  gas.fbmSyncDrive = () => Promise.resolve({ ok: false, code: 'LOGIN_FAILED', error: 'FBM từ chối đăng nhập', status: statusGas({ phase: 'paused', lastError: 'FBM từ chối đăng nhập' }) });
  await gas.fbmSyncForceLogin();
  check(so, 'lượt hủy phiên cũ kết thúc lỗi do GAS: chỉ hiện chữ GAS, không ghi Log lại lỗi của chính GAS',
    [dongBao(gas), logGas],
    [['fbmClient:FBM từ chối đăng nhập'], []]);
}

async function testChapThuan(so) {
  const { hop } = taoBo();
  const chay = [], gui = [];
  hop.syncPanelToggle = () => null;
  hop.fbmSyncRun = (mode, extra) => { chay.push([mode, extra, hop.fbmSyncRunChoice('mode')]); return Promise.resolve(null); };
  await hop.fbmSyncApprovePush('abcd1234-2');
  const that = taoBo().hop;
  that.fbmSyncDrive = (command, payload) => { gui.push([command, payload.kind, payload.mode, payload.approvedFingerprint]); return Promise.resolve({ ok: true, status: statusGas({ phase: 'done' }) }); };
  that.fbmSyncPaint = () => {};
  await that.fbmSyncRun('push', { approvedFingerprint: 'abcd1234-2' });
  check(so, 'K6: bấm Chấp thuận mở ngay lượt tay chiều Đẩy mang dấu tập đang hiện (không có lệnh duyệt riêng); lệnh start gửi dấu xuống GAS',
    [chay, gui], [[['push', { approvedFingerprint: 'abcd1234-2' }, 'push']], [['start', 'sync', 'push', 'abcd1234-2']]]);
}

async function testKhoaNutKhiDangLam(so) {
  // Chống bấm đúp: lệnh đang bay giữ khóa ở kho bận chung, bộ vẽ tắt đúng nút đó; bấm lại khi còn bay không gửi lần hai, xong thì nút mở lại không cần status.
  const { hop, dom } = taoBo();
  hop.fbmSyncInstall();
  let xong = null, goi = 0;
  hop.fbmSyncRun = () => { goi += 1; return new Promise((resolve) => { xong = () => resolve(null); }); };
  const nut = nutLenh(dom, 'syncRun');
  bamNut(dom, nut); bamNut(dom, nut);
  await choVong();
  const veNut = () => dom.document.querySelector('[data-action="syncRun"]');
  const khiDang = [goi, Object.keys(hop.SIDEBAR_BUSY.keys), !!(veNut() && veNut().disabled)];
  xong();
  await choVong(); await choVong();
  check(so, 'bấm đúp Bắt đầu chỉ gửi một lệnh, nút vẽ tắt trong lúc bay và mở lại khi xong',
    [khiDang, Object.keys(hop.SIDEBAR_BUSY.keys), !!(veNut() && veNut().disabled)],
    [[1, ['syncRun'], true], [], false]);
}

async function testGiuLenhTrongState(so) {
  // Lượt nền kẹt giữ khóa GAS nên lệnh Bắt đầu có thể chờ hàng chục giây; đồng hồ hỏi GAS vẽ lại màn giữa chừng không được mở lại nút, không thì lần bấm thứ hai sinh popup thứ hai bị đóng im lặng.
  const { hop } = taoBo();
  let traLoi = null, loiGui = null;
  hop.callServer = CAM_GOI_THANG; hop.fbmSyncCommand = (name) => name === 'start' ? new Promise((resolve, reject) => { traLoi = resolve; loiGui = reject; }) : Promise.resolve({ ok: true });
  const nut = () => hop.fbmSyncRunActionBlock(statusGas({ phase: 'idle' }));
  const dangGui = hop.fbmSyncDrive('start', { kind: 'sync', mode: 'read' }, 'run');
  await choVong();
  const khiCho = [hop.sidebarBusyKeyHeld('fbmCommand'), nut().disabled, nut().label];
  traLoi({ ok: false, code: 'X', status: statusGas({ phase: 'error' }) });
  await dangGui;
  const sauKhiTra = [hop.sidebarBusyKeyHeld('fbmCommand'), !!nut().disabled];
  const lanHai = hop.fbmSyncDrive('start', { kind: 'sync', mode: 'read' }, 'run').then(() => 'ok', () => 'loi');
  await choVong();
  loiGui(new Error('mạng'));
  const ketLanHai = await lanHai;
  check(so, 'lệnh đang gửi giữ khóa fbmCommand: status vẽ lại vẫn khóa nút Chạy kèm chữ Đang gửi lệnh; GAS trả lời hoặc lỗi thì khóa gỡ, nút mở',
    [khiCho, sauKhiTra, ketLanHai, hop.sidebarBusyKeyHeld('fbmCommand')],
    [[true, true, 'Đang gửi lệnh...'], [false, false], 'loi', false]);
}

async function chay(so) {
  section('FBM sync — Sidebar: nút Chạy, Dừng, Đặt lại, Hủy phiên cũ, Chấp thuận');
  try { taoSidebarDongBo(); } catch (error) { return ghiLoiNap(so, 'nạp renderer Sidebar Đồng bộ FBM', error); }
  await testChayGuiGoi(so);
  await testChayLoi(so);
  await testDung(so);
  await testDatLaiVaHuyPhien(so);
  await testChapThuan(so);
  await testKhoaNutKhiDangLam(so);
  await testGiuLenhTrongState(so);
}

module.exports = { chay };
