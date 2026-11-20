/**
 * Mọi lệnh trong bảng lệnh chạy qua đúng cửa lệnh `controlDispatch` như Sidebar và relay gọi thật, không ném và không để lọt bí mật phiên ngoài phong bì request. Các ca khác gọi thẳng hàm bên trong nên không thấy cửa ra; thiếu ca này thì nơi tạo kết quả thêm trường mới không ai biết cho tới khi người dùng bấm nút.
 * Bảng ca phải phủ đủ bảng lệnh, mọi loại lượt của `start` và mọi phần cài đặt của đồng bộ (trừ ngầm định kéo FBM, cần Category, và công tắc tổng, đi qua `set_master`): thêm lệnh, loại lượt hay phần cài đặt mà quên ca thì test đỏ.
 */
const { section, check } = require('../../lib/assert');
const { workflowGas } = require('../../lib/fbm/hop-dong-bo');
const { datCongTac } = require('../../lib/fbm/cai-dat-thu');
const { datState } = require('../../lib/fbm/dat-state');

/** Hộp cát đủ tệp cho mọi lệnh (lưu cài đặt chung đổi mã ra khách qua cổng mã, `trace_read` đọc sổ bước). */
const HOP = { extraFiles: ['server/gate/IdGate.js', 'fbm_sync/diagnostic/Trace.js', 'fbm_sync/read/RecordSyncInfo.js', 'fbm_sync/read/RecordSyncLabels.js'], LOG_WARN: 'warn' };

/** Mở lượt nhận dạng rồi để máy A nhận phong bì, cho các lệnh cần lượt đang chờ response. */
function luotDangCho(FbmSync) {
  FbmSync.controlDispatch('start', { kind: 'identity_probe', machineId: 'may-A' });
  return FbmSync.controlDispatch('heartbeat', { trigger: 'run_now', machineId: 'may-A' }, 'relay').request;
}

/** Mỗi ca: `ten` hiện trong báo cáo, `lenh`, `payload` (hoặc hàm dựng payload từ FbmSync), `kenh`, `chuan` chuẩn bị state trước. */
const dangNhapDaLuu = (F) => { F.credentialRead = () => ({ configured: true, credentialRef: 'cred-test-1234', ciphertext: null, public: {} }); };

/** Giá trị bí mật phiên đặt vào ô lượt trước mỗi lệnh; ngoài `request` (body gửi FBM cần chúng) không được xuất hiện ở đâu trong kết quả. */
const BI_MAT = { cookie: 'bi-mat-cookie-7f3a', customerAuthorized: 'bi-mat-customer-9c1d', activityAuthorized: 'bi-mat-activity-2b8e' };

const CA = [
  { lenh: 'start', ten: 'start sync', payload: { kind: 'sync', mode: 'check', machineId: 'may-A' } },
  { lenh: 'start', ten: 'start identity_check', payload: { kind: 'identity_check', machineId: 'may-A' } },
  { lenh: 'start', ten: 'start identity_probe', payload: { kind: 'identity_probe', machineId: 'may-A' } },
  { lenh: 'start', ten: 'start login_test', payload: { kind: 'login_test', credentialRef: 'cred-test-1234', machineId: 'may-A' }, chuan: dangNhapDaLuu },
  { lenh: 'start', ten: 'start login_force', payload: { kind: 'login_force', machineId: 'may-A' }, chuan: (F) => { dangNhapDaLuu(F); datState(F, { loginForceOffered: true }); } },
  { lenh: 'heartbeat', ten: 'heartbeat nhận lượt', kenh: 'relay', payload: { trigger: 'run_now', machineId: 'may-A' }, chuan: (F) => { F.controlDispatch('start', { kind: 'identity_probe', machineId: 'may-A' }); } },
  { lenh: 'heartbeat', ten: 'heartbeat chuông không có lượt', kenh: 'relay', payload: { trigger: 'alarm', machineId: 'may-A' } },
  { lenh: 'continue', ten: 'continue nộp response', kenh: 'relay', payload: (F) => { const request = luotDangCho(F); return { machineId: 'may-A', response: { ok: true, status: 200, body: '{"d":{}}', transport: { contract: F.protocol.contract }, trace: [{ stage: 'fbm_tab_replied', requestId: request.id }] } }; } },
  { lenh: 'continue', ten: 'continue nộp lỗi', kenh: 'relay', payload: (F) => { const request = luotDangCho(F); return { machineId: 'may-A', error: { requestId: request.id, code: 'FBM_TAB_MISSING', message: 'Không thấy tab FBM.' } }; } },
  { lenh: 'cancel', ten: 'cancel lượt đang chạy', chuan: (F) => { luotDangCho(F); } },
  { lenh: 'stop_background', ten: 'stop_background' },
  { lenh: 'assign_background_machine', ten: 'giao máy chạy nền', payload: { machineId: 'may-A', name: 'Máy bàn' } },
  { lenh: 'release_background_machine', ten: 'gỡ máy chạy nền', chuan: (F) => { F.backgroundMachineWrite(F.machineAssigned('may-A', 'Máy bàn', Date.now())); } },
  { lenh: 'open_conflict', ten: 'open_conflict không có xung đột', payload: { machineId: 'may-A' } },
  { lenh: 'confirm_conflict', ten: 'confirm_conflict không có xung đột', payload: { entity: 'customer', id: 'CUS-1', choice: 'shin' } },
  { lenh: 'save_settings', phan: 'run', ten: 'lưu tham số phiên', payload: { patches: { fbm_run: { approvalThreshold: 5, scopeLimited: true, scopeCodes: 'ALT00010' }, fbm_master: { enabled: true } } } },
  { lenh: 'save_settings', phan: 'run', ten: 'lưu tham số phiên sai ngưỡng', payload: { patches: { fbm_run: { approvalThreshold: -1 } } } },
  { lenh: 'save_settings', phan: 'run', ten: 'lưu tham số phiên sai mã khách', payload: { patches: { fbm_run: { scopeCodes: 'ALT 00010!' } } } },
  { lenh: 'save_settings', phan: 'run', ten: 'lưu tham số phiên sai khoảng nghỉ request', payload: { patches: { fbm_run: { requestGapMinSeconds: 5, requestGapMaxSeconds: 1 } } } },
  { lenh: 'save_settings', phan: 'account', ten: 'lưu cấu hình tài khoản', payload: { patches: { fbm_account: { customerPrefix: 'ALT', customerCodeLength: '8' } } } },
  { lenh: 'save_settings', phan: 'account', ten: 'lưu cấu hình tài khoản thiếu cặp', payload: { patches: { fbm_account: { customerPrefix: 'ALT', customerCodeLength: '' } } } },
  { lenh: 'save_settings', phan: 'extension', ten: 'lưu nhịp Extension', payload: { patches: { fbm_extension: { pollMinutes: 5, runOnStartup: true } } } },
  { lenh: 'save_settings', phan: 'extension', ten: 'lưu nhịp Extension sai', payload: { patches: { fbm_extension: { pollMinutes: 'x', runOnStartup: true } } } },
  { lenh: 'save_settings', phan: 'background', ten: 'lưu lịch nền', payload: { patches: { fbm_background: { heartbeatMinutes: 5, customerFullMinutes: 60 } } } },
  { lenh: 'save_settings', phan: 'background', ten: 'lưu lịch nền chạy dày chưa xác nhận', payload: { patches: { fbm_background: { customerFullEnabled: true, customerFullMinutes: 1 } } } },
  { lenh: 'save_settings', phan: 'background', ten: 'lưu lịch nền sai', payload: { patches: { fbm_background: { heartbeatMinutes: 'x' } } } },
  { lenh: 'save_settings', phan: 'loginPolicy', ten: 'lưu chính sách tự đăng nhập', payload: { patches: { fbm_login_policy: { enabled: false, autoOpenTab: true, retryEnabled: true, retryMinutes: 30 } } } },
  { lenh: 'reset_settings', phan: 'run', ten: 'đặt tham số phiên về mặc định', payload: { section: 'fbm_run' } },
  { lenh: 'set_master', ten: 'set_master', payload: { enabled: true } },
  { lenh: 'save_credential', ten: 'save_credential thiếu dữ liệu', payload: {} },
  { lenh: 'reset_state', ten: 'reset_state' },
  { lenh: 'retry_push_failures', ten: 'retry_push_failures không có lỗi đẩy' },
  { lenh: 'retry_push_failures', ten: 'retry_push_failures mở lại nhóm lỗi', chuan: (F) => { F.pushFailuresWrite({ hashes: { 'customer:CUS-1': 'h1' }, details: {} }); F.recordChange = (runId, plan) => plan({ read: (entity) => entity === 'customer' ? [{ id: 'CUS-1' }] : [], busy: () => ({}) }); } },
  { lenh: 'client_error', ten: 'client_error', payload: { message: 'Sidebar báo lỗi thử.', action: 'sidebar_error' } },
  { lenh: 'relay_config', ten: 'relay_config', chuan: (F) => { F.relayUrlStored = () => 'https://script.test/exec'; } },
  { lenh: 'relay_rotate_key', ten: 'relay_rotate_key', chuan: (F) => { F.relayUrlStored = () => 'https://script.test/exec'; } },
  { lenh: 'relay_switch_log', ten: 'relay_switch_log', payload: { decision: 'keep', fromSpreadsheetId: 'sheet-cu' } },
  { lenh: 'record_sync_info', ten: 'record_sync_info bản ghi không còn trên Sheet', payload: { entity: 'customer', id: 'CUS-1' }, chuan: (F) => { F.recordSyncInfoRead = () => ({ ok: true, found: false, labels: {}, values: {} }); } },
  { lenh: 'record_sync_labels', ten: 'record_sync_labels khách không còn trên Sheet', payload: { customerId: 'CUS-1', activityIds: [] }, chuan: (F) => { F.readLocalById = () => null; } },
  { lenh: 'status', ten: 'status' },
  { lenh: 'trace_read', ten: 'trace_read' }
];

/**
 * Cờ của từng lệnh (`lock` chạy trong khóa điều phối, `slice` trong ranh giới lát, `reply` ghi Log khi bận bỏ kết quả, `relay` relay được gọi, `drives` cần mã máy, `view` gắn status). Đổi cờ là đổi hành vi khóa và ranh giới lát của lệnh, nên phải sửa cả bảng này có chủ đích.
 */
const CO_MONG_DOI = {
  start: 'lock drives', continue: 'lock slice reply relay', heartbeat: 'lock relay',
  assign_background_machine: 'lock', release_background_machine: 'lock', cancel: '', stop_background: '',
  open_conflict: 'lock slice drives', confirm_conflict: 'lock', save_settings: 'lock', reset_settings: 'lock', set_master: '',
  save_credential: 'lock', reset_state: 'lock', retry_push_failures: 'lock', client_error: 'lock reply',
  relay_config: 'lock noview', relay_rotate_key: 'lock noview', relay_switch_log: 'noview', record_sync_info: 'noview', record_sync_labels: 'noview', status: 'noview', trace_read: 'noview'
};
const coCua = (spec) => ['lock', 'slice', 'reply', 'relay', 'drives'].filter((co) => spec[co] === true).concat(spec.view === false ? ['noview'] : []).join(' ');

async function chay(so) {
  section('FBM sync — kết quả mọi lệnh qua cửa ra');
  const mau = workflowGas(HOP).hop.FbmSync;
  const thieu = Object.keys(mau.COMMANDS).filter((lenh) => !CA.some((ca) => ca.lenh === lenh))
    .concat(Object.keys(mau.START_KINDS).filter((kind) => !CA.some((ca) => ca.lenh === 'start' && ca.payload.kind === kind)).map((kind) => 'start ' + kind))
    .concat(Object.keys(mau.SETTING_SECTIONS).filter((phan) => phan !== 'pullDefaults' && phan !== 'master' && !CA.some((ca) => ca.phan === phan)).map((phan) => 'cài đặt ' + phan));
  check(so, 'bảng ca phủ đủ mọi lệnh, mọi loại lượt của start và mọi mục cài đặt', thieu, []);
  const coThat = {};
  Object.keys(mau.COMMANDS).forEach((lenh) => { coThat[lenh] = coCua(mau.COMMANDS[lenh]); });
  check(so, 'cờ lock, slice, reply, relay, drives, view của từng lệnh đúng bảng mong đợi', coThat, CO_MONG_DOI);

  const lo = [], nem = [], sai = [];
  CA.forEach((ca) => {
    const { hop } = workflowGas(HOP);
    const F = hop.FbmSync, logs = [];
    hop.logEvent = (line) => { logs.push(line); };
    datCongTac(hop, true);
    try {
      if (ca.chuan) { ca.chuan(F); }
      const payload = typeof ca.payload === 'function' ? ca.payload(F) : (ca.payload || {});
      datState(F, { session: Object.assign({}, F.stateRead().session, BI_MAT) });
      // Ghi lúc phần ruột của lệnh bắt đầu: đang trong khóa, trong lát hay không, để so với cờ khai trong bảng lệnh.
      let trongKhoa = 0, trongLat = 0;
      const khoa = F.withOrchestrationLock, lat = F.runSlice, spec = F.COMMANDS[ca.lenh], chayGoc = spec.run;
      F.withOrchestrationLock = (fn) => { trongKhoa += 1; try { return khoa(fn); } finally { trongKhoa -= 1; } };
      F.runSlice = (fn, st) => { trongLat += 1; try { return lat(fn, st); } finally { trongLat -= 1; } };
      spec.run = (input, st) => { if ((trongKhoa > 0) !== (spec.lock === true) || (trongLat > 0) !== (spec.slice === true)) { sai.push(ca.ten + ': khóa ' + (trongKhoa > 0) + ', lát ' + (trongLat > 0)); } return chayGoc(input, st); };
      logs.length = 0;
      const ketQua = Object.assign({}, F.controlDispatch(ca.lenh, payload, ca.kenh));
      delete ketQua.request;
      const chu = JSON.stringify(ketQua);
      Object.keys(BI_MAT).forEach((khoa) => { if (chu.indexOf(BI_MAT[khoa]) >= 0) { lo.push(ca.ten + ': ' + khoa); } });
    } catch (error) {
      nem.push(ca.ten + ': ' + String(error && (error.code || error.message)));
    }
  });
  check(so, 'không lệnh nào ném lỗi khi chạy qua cửa lệnh', nem, []);
  check(so, 'phần ruột mỗi lệnh chạy trong khóa điều phối và trong lát đúng như cờ lock, slice khai trong bảng lệnh', sai, []);
  check(so, 'không lệnh nào để lọt bí mật phiên FBM ra ngoài phong bì request', lo, []);

  // Đường đọc cột đồng bộ cho form Sửa: nhãn lấy từ SYNC_SCHEMA, giá trị luôn là chuỗi, thiếu thực thể/mã thì ném chứ không trả rỗng im lặng.
  const { hop: hopSync } = workflowGas(HOP);
  hopSync.SYNC_SCHEMA = { customer: { fbmCustomerCode: { label: 'Mã khách FBM' }, fbmHash: { label: 'Dấu vân FBM' }, syncedAt: { label: 'Đồng bộ lúc' } }, activity: { fbmId: { label: 'FBM ID' } } };
  hopSync.FbmSync.readLocalById = (entity, id) => id === 'CUS-1' ? { id, fbmCustomerCode: 'ALT001', fbmId: 'F1', syncStatus: 'Đã đồng bộ', syncedAt: '2026-11-01 10:00' } : null;
  const doc = hopSync.FbmSync.recordSyncInfoRead({ entity: 'customer', id: 'CUS-1' });
  check(so, 'đọc cột đồng bộ một khách: có nhãn từ SYNC_SCHEMA, thiếu cột thì chuỗi rỗng',
    [doc.found, doc.labels.fbmCustomerCode, doc.values.fbmCustomerCode, doc.values.fbmHash, doc.values.syncedAt], [true, 'Mã khách FBM', 'ALT001', '', '2026-11-01 10:00']);
  check(so, 'bản ghi không còn trên Sheet thì found=false chứ không ném',
    hopSync.FbmSync.recordSyncInfoRead({ entity: 'activity', id: 'ACT-9' }).found, false);
  // Nhãn đồng bộ của màn xem: một bảng đổi tình trạng sang chữ, quyền Không/Cấm thắng tình trạng, chữ lạ hiện nguyên văn (không che).
  const nhan = (ban) => hopSync.FbmSync.syncLabelOf(ban);
  const SS = hopSync.FbmSync.SYNC_STATUS;
  check(so, 'bảng nhãn đồng bộ bao đủ mọi tình trạng của SYNC_STATUS', Object.keys(SS).filter((k) => !hopSync.FbmSync.SYNC_LABELS[k]), []);
  check(so, 'nhãn: đã đồng bộ xanh, ô trống là chờ, xung đột cam, lỗi đỏ',
    [nhan({ syncStatus: SS.synced }), nhan({ syncStatus: '' }), nhan({ syncStatus: SS.conflict }), nhan({ syncStatus: SS.error })].map((n) => n.text + '/' + n.tone),
    ['Đã đồng bộ/ok', 'Chờ đồng bộ/neutral', 'Xung đột/warning', 'Lỗi đồng bộ/error']);
  check(so, 'quyền Không/Cấm đồng bộ thắng tình trạng; quyền Cho phép thì ghi tình trạng',
    [nhan({ fbmSyncPermission: 'Cấm đồng bộ', syncStatus: SS.synced }).text, nhan({ fbmSyncPermission: 'Không đồng bộ', syncStatus: SS.error }).text, nhan({ fbmSyncPermission: 'Cho phép', syncStatus: SS.synced }).text],
    ['Cấm đồng bộ', 'Không đồng bộ', 'Đã đồng bộ']);
  check(so, 'tình trạng lạ hiện nguyên văn tông warning, không đổi thành chữ khác', nhan({ syncStatus: 'chữ sửa tay' }), { text: 'chữ sửa tay', tone: 'warning' });
  hopSync.entityReadCombinedFields = () => undefined;
  hopSync.entityReadContext = () => ({});
  hopSync.entityReadByIds = (ctx, ids) => ({ ids });
  hopSync.entityBlockRecords = (blk) => blk.ids.map((id) => ({ id, syncStatus: SS.synced, fbmSyncPermission: 'Cho phép' }));
  hopSync.FbmSync.readLocalById = (entity, id) => id === 'CUS-1' ? { id, fbmCustomerCode: 'ALT001', syncStatus: SS.conflict, fbmSyncPermission: 'Cho phép' } : null;
  const nhanDoc = hopSync.FbmSync.recordSyncLabelsRead({ customerId: 'CUS-1', activityIds: ['ACT-1', 'ACT-2'] });
  check(so, 'đọc nhãn màn xem: mã khách FBM, nhãn khách và nhãn từng giao dịch trong một lời gọi',
    [nhanDoc.customer.fbmCustomerCode, nhanDoc.customer.label.text, Object.keys(nhanDoc.activities), nhanDoc.activities['ACT-2'].text], ['ALT001', 'Xung đột', ['ACT-1', 'ACT-2'], 'Đã đồng bộ']);
  check(so, 'khách không còn trên Sheet thì customer là null', hopSync.FbmSync.recordSyncLabelsRead({ customerId: 'CUS-9' }).customer, null);
  let loiNhan = '';
  try { hopSync.FbmSync.recordSyncLabelsRead({ customerId: ' ' }); } catch (e) { loiNhan = e.message; }
  check(so, 'thiếu mã khách thì ném lỗi rõ', /customerId/.test(loiNhan), true);
  let loiThuc = '', loiMa = '';
  try { hopSync.FbmSync.recordSyncInfoRead({ entity: 'category', id: 'x' }); } catch (e) { loiThuc = e.message; }
  try { hopSync.FbmSync.recordSyncInfoRead({ entity: 'customer', id: ' ' }); } catch (e) { loiMa = e.message; }
  check(so, 'thực thể ngoài SYNC_SCHEMA hoặc mã rỗng thì ném lỗi rõ', [/entity/.test(loiThuc), /id/.test(loiMa)], [true, true]);
}

module.exports = { chay };
